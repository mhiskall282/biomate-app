package com.biomate.app.data.repository

import com.biomate.app.data.ConnectivityObserver
import com.biomate.app.data.local.HistoryDao
import com.biomate.app.data.local.HistoryEntity
import com.biomate.app.data.local.PendingRequestDao
import com.biomate.app.data.local.PendingRequestEntity
import com.biomate.app.data.local.UsageEventDao
import com.biomate.app.data.local.UsageEventEntity
import com.biomate.app.data.remote.ChatMessage
import com.biomate.app.data.remote.ImageGenerationRequest
import com.biomate.app.data.remote.ImageUrlWrapper
import com.biomate.app.data.remote.JsonSchemaWrapper
import com.biomate.app.data.remote.NetworkModule
import com.biomate.app.data.remote.OpenAIChatRequest
import com.biomate.app.data.remote.Quiz
import com.biomate.app.data.remote.ResponseFormat
import com.biomate.app.data.remote.SpecimenIdentification
import com.biomate.app.data.remote.VisionChatRequest
import com.biomate.app.data.remote.VisionContentBlock
import com.biomate.app.data.remote.VisionMessage
import com.biomate.app.data.remote.quizJsonSchema
import com.biomate.app.data.remote.specimenJsonSchema
import com.google.gson.Gson

/**
 * Unified BioMate AI Service.
 * Single entry point for all AI functionality in BioMate.
 * Ensures consistent pedagogical style, Ghanaian context, and curriculum grounding.
 * Handles LLM orchestration, vision, assessment generation, and offline queueing.
 */
class BioMateAIService(
    private val historyDao: HistoryDao,
    private val pendingRequestDao: PendingRequestDao,
    private val usageEventDao: UsageEventDao,
    private val connectivityObserver: ConnectivityObserver,
    private val learningRepository: LearningRepository,
    private val translationRepository: TranslationRepository
) {
    private val gson = Gson()

    /**
     * Master entry point for contextual chat and tutoring.
     * Understands Strand, Topic, Concept, Simulation State, and Learner Mastery.
     */
    suspend fun askTutor(context: BioMateAIContext): UnifiedTutorResult {
        if (!connectivityObserver.isOnlineNow()) return UnifiedTutorResult.Error("BioMate needs an internet connection for this.")

        return try {
            val adaptiveNote = context.topic?.let { learningRepository.buildAdaptivePromptContext(it) } ?: ""
            val historyNote = learningRepository.buildLearnerProfileContext()
            
            val system = BioMatePromptProvider.getSystemPrompt(context, adaptiveNote, historyNote)
            val user = BioMatePromptProvider.buildUserPrompt(context)

            val response = NetworkModule.openAIService.getChatCompletion(
                authHeader = NetworkModule.openAIAuthHeader(),
                request = OpenAIChatRequest(
                    messages = listOf(ChatMessage("system", system), ChatMessage("user", user)),
                    temperature = 0.4
                )
            )

            val text = response.choices.firstOrNull()?.message?.content ?: return UnifiedTutorResult.Error("No response from BioMate.")
            
            // Translation Flow: If a local language is requested and it's not English
            var translated: String? = null
            if (context.language != "English" && context.language != "Standard") {
                val translationResult = translationRepository.translate(TranslationParams(
                    sourceText = text,
                    targetLanguageCode = getLanguageCode(context.language),
                    targetLanguageLabel = context.language
                ))
                if (translationResult is TranslationResult.Success) {
                    translated = translationResult.text
                }
            }

            recordEvent("ai_asked", context.topic ?: context.simulation ?: "general")
            UnifiedTutorResult.Success(BioMateAIResponse(
                answer = text,
                translatedAnswer = translated
            ))
        } catch (e: Exception) {
            UnifiedTutorResult.Error("Couldn't reach BioMate: ${e.message}")
        }
    }

    /**
     * Generates a curriculum-grounded lesson or simulation scenario.
     */
    suspend fun generateContent(params: SimulationParams): SimulationResult {
        recordEvent("topic_searched", params.topic)

        if (!connectivityObserver.isOnlineNow()) {
            val cached = historyDao.findCachedSimulation(params.cacheKey())
            if (cached != null) return SimulationResult.Success(cached.fullText, fromCache = true)
            
            pendingRequestDao.insert(PendingRequestEntity(
                requestType = "simulation",
                payloadJson = gson.toJson(params),
                createdAt = System.currentTimeMillis()
            ))
            return SimulationResult.Queued
        }

        return try {
            val adaptiveNote = learningRepository.buildAdaptivePromptContext(params.topic)
            val historyNote = learningRepository.buildLearnerProfileContext()

            val system = BioMatePromptProvider.getContentGenerationPrompt(params, adaptiveNote, historyNote)
            val user = "Biology topic: ${params.topic}\nContext hint: ${params.culturalContext}"

            val response = NetworkModule.openAIService.getChatCompletion(
                authHeader = NetworkModule.openAIAuthHeader(),
                request = OpenAIChatRequest(messages = listOf(ChatMessage("system", system), ChatMessage("user", user)))
            )

            val text = response.choices.firstOrNull()?.message?.content ?: return SimulationResult.Error("No content generated.")
            
            historyDao.insert(HistoryEntity(
                type = "simulation",
                snippet = params.topic,
                fullText = text,
                paramsKey = params.cacheKey(),
                createdAt = System.currentTimeMillis()
            ))
            
            SimulationResult.Success(text, fromCache = false)
        } catch (e: Exception) {
            SimulationResult.Error("Generation error: ${e.message}")
        }
    }

    /**
     * Evaluates a learner's answer against a concept.
     */
    suspend fun evaluateAnswer(context: BioMateAIContext): UnifiedTutorResult {
        if (!connectivityObserver.isOnlineNow()) return UnifiedTutorResult.Error("Offline")
        
        return try {
            val system = BioMatePromptProvider.getEvaluationPrompt()
            val user = "Concept: ${context.concept}\nCorrect Answer: ${context.correctAnswer}\nLearner Answer: ${context.learnerAnswer}"
            
            val response = NetworkModule.openAIService.getChatCompletion(
                authHeader = NetworkModule.openAIAuthHeader(),
                request = OpenAIChatRequest(messages = listOf(ChatMessage("system", system), ChatMessage("user", user)))
            )
            
            val text = response.choices.firstOrNull()?.message?.content ?: return UnifiedTutorResult.Error("No evaluation")
            UnifiedTutorResult.Success(BioMateAIResponse(answer = text))
        } catch (e: Exception) {
            UnifiedTutorResult.Error(e.message ?: "Evaluation error")
        }
    }

    /**
     * Generates a targeted recommendation based on performance.
     */
    suspend fun generateRecommendation(masteryData: String): UnifiedTutorResult {
        if (!connectivityObserver.isOnlineNow()) return UnifiedTutorResult.Error("Offline")
        
        return try {
            val system = BioMatePromptProvider.getRecommendationPrompt()
            val user = "Mastery Data: $masteryData"
            
            val response = NetworkModule.openAIService.getChatCompletion(
                authHeader = NetworkModule.openAIAuthHeader(),
                request = OpenAIChatRequest(messages = listOf(ChatMessage("system", system), ChatMessage("user", user)))
            )
            
            val text = response.choices.firstOrNull()?.message?.content ?: return UnifiedTutorResult.Error("No recommendation")
            UnifiedTutorResult.Success(BioMateAIResponse(answer = text))
        } catch (e: Exception) {
            UnifiedTutorResult.Error(e.message ?: "Recommendation error")
        }
    }

    /**
     * Generates a hint for the current context.
     */
    suspend fun generateHint(context: BioMateAIContext): UnifiedTutorResult {
        return askTutor(context.copy(question = "Give me a hint for this.", role = "assistant"))
    }

    /**
     * Generates a targeted assessment quiz based on lesson content.
     */
    suspend fun generateQuiz(topic: String, lessonText: String, difficulty: String): QuizResult {
        if (!connectivityObserver.isOnlineNow()) return QuizResult.Error("Quiz generation needs an internet connection.")

        return try {
            val system = BioMatePromptProvider.getQuizSystemPrompt(difficulty)
            val request = OpenAIChatRequest(
                messages = listOf(
                    ChatMessage(role = "system", content = system),
                    ChatMessage(role = "user", content = "Topic: $topic\n\nLesson content:\n$lessonText")
                ),
                response_format = ResponseFormat(
                    json_schema = JsonSchemaWrapper(name = "biology_quiz", schema = quizJsonSchema)
                )
            )
            val response = NetworkModule.openAIService.getChatCompletion(NetworkModule.openAIAuthHeader(), request)
            val jsonText = response.choices.firstOrNull()?.message?.content ?: return QuizResult.Error("No quiz returned.")
            
            recordEvent("quiz_generated", topic)
            QuizResult.Success(gson.fromJson(jsonText, Quiz::class.java))
        } catch (e: Exception) {
            QuizResult.Error("Quiz Generation Error: ${e.message}")
        }
    }

    /**
     * Visual identification of biological specimens (leaves, insects, slides).
     */
    suspend fun identifySpecimen(imageBase64: String): IdentifyResult {
        if (!connectivityObserver.isOnlineNow()) return IdentifyResult.Error("Identification needs an internet connection.")

        return try {
            val system = BioMatePromptProvider.getIdentifySystemPrompt()
            val dataUrl = "data:image/jpeg;base64,$imageBase64"
            val request = VisionChatRequest(
                messages = listOf(
                    VisionMessage("system", listOf(VisionContentBlock("text", system))),
                    VisionMessage("user", listOf(
                        VisionContentBlock("text", "Identify this specimen for a Ghana SHS student."),
                        VisionContentBlock("image_url", image_url = ImageUrlWrapper(dataUrl))
                    ))
                ),
                response_format = ResponseFormat(json_schema = JsonSchemaWrapper("specimen_id", specimenJsonSchema))
            )

            val response = NetworkModule.openAIService.getVisionCompletion(NetworkModule.openAIAuthHeader(), request)
            val jsonText = response.choices.firstOrNull()?.message?.content ?: return IdentifyResult.Error("No identification returned.")
            
            recordEvent("specimen_identified", "vision")
            IdentifyResult.Success(gson.fromJson(jsonText, SpecimenIdentification::class.java))
        } catch (e: Exception) {
            IdentifyResult.Error("Vision Error: ${e.message}")
        }
    }

    /**
     * Explains a specific simulation trial result.
     */
    suspend fun explainTrial(simulationType: String, parametersSummary: String, ratePercent: Double, limitingFactor: String): TrialExplanationResult {
        if (!connectivityObserver.isOnlineNow()) return TrialExplanationResult.Error("Explanation needs an internet connection.")
        
        return try {
            val system = BioMatePromptProvider.SIMULATION_FEEDBACK_PROMPT
            val user = "Simulation: $simulationType\nParameters: $parametersSummary\nResult: ${ratePercent.toInt()}% rate\nLimiting factor: $limitingFactor"
            
            val response = NetworkModule.openAIService.getChatCompletion(
                authHeader = NetworkModule.openAIAuthHeader(),
                request = OpenAIChatRequest(messages = listOf(ChatMessage("system", system), ChatMessage("user", user)))
            )
            val text = response.choices.firstOrNull()?.message?.content ?: return TrialExplanationResult.Error("No explanation returned.")
            
            recordEvent("trial_explained", simulationType)
            TrialExplanationResult.Success(text)
        } catch (e: Exception) {
            TrialExplanationResult.Error("Trial Explanation Error: ${e.message}")
        }
    }

    /**
     * Generates a biological illustration using DALL-E.
     */
    suspend fun generateIllustration(topic: String, sceneHint: String): ImageResult {
        if (!connectivityObserver.isOnlineNow()) return ImageResult.Error("Image generation needs an internet connection.")
        
        return try {
            val prompt = """
                Educational illustration for Ghana SHS Biology. Topic: $topic.
                Context: $sceneHint. Simple, colorful, clear digital art. No text.
            """.trimIndent()
            val response = NetworkModule.openAIService.generateImage(
                authHeader = NetworkModule.openAIAuthHeader(),
                request = ImageGenerationRequest(prompt = prompt)
            )
            val b64 = response.data.firstOrNull()?.b64_json ?: return ImageResult.Error("No image returned.")
            
            recordEvent("image_generated", topic)
            ImageResult.Success(b64)
        } catch (e: Exception) {
            ImageResult.Error("Illustration Error: ${e.message}")
        }
    }

    private suspend fun recordEvent(type: String, label: String) {
        usageEventDao.insert(UsageEventEntity(eventType = type, label = label, createdAt = System.currentTimeMillis()))
    }

    private fun getLanguageCode(label: String): String = when(label) {
        "Twi" -> "tw"
        "Ewe" -> "ee"
        "Ga" -> "ga"
        "Dagbani" -> "dag"
        "Frafra" -> "gaa"
        else -> "tw"
    }
}
