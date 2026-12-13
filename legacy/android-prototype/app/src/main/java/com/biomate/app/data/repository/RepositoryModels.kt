package com.biomate.app.data.repository

import com.biomate.app.data.remote.Quiz

/** Everything the Simulate screen sends when requesting a generation. */
data class SimulationParams(
    val topic: String,
    val culturalContext: String,
    val learnerAge: String,
    val learningObjective: String,
    val languageDifficulty: String,
    val pedagogyStyle: String,
    val simplifiedLanguage: Boolean
) {
    /** A canonical key for cache lookup / dedupe - - same inputs, same key. */
    fun cacheKey(): String =
        listOf(topic, culturalContext, learnerAge, learningObjective, languageDifficulty, pedagogyStyle, simplifiedLanguage)
            .joinToString("|") { it.toString().trim().lowercase() }
}

data class TranslationParams(
    val sourceText: String,
    val targetLanguageCode: String,
    val targetLanguageLabel: String
) {
    fun cacheKey(): String = "${sourceText.trim().lowercase()}|$targetLanguageCode"
}

sealed class SimulationResult {
    data class Success(val text: String, val fromCache: Boolean) : SimulationResult()
    data object Queued : SimulationResult()
    data class Error(val message: String) : SimulationResult()
}

sealed class TranslationResult {
    data class Success(val text: String, val fromCache: Boolean, val translationId: Long? = null) : TranslationResult()
    data object Queued : TranslationResult()
    data class Error(val message: String) : TranslationResult()
}

sealed class QuizResult {
    data class Success(val quiz: Quiz) : QuizResult()
    data class Error(val message: String) : QuizResult()
}

sealed class ImageResult {
    data class Success(val base64: String) : ImageResult()
    data class Error(val message: String) : ImageResult()
}

sealed class VideosResult {
    data class Success(val videos: List<com.biomate.app.data.remote.YouTubeItem>) : VideosResult()
    data class Error(val message: String) : VideosResult()
}

sealed class IdentifyResult {
    data class Success(val identification: com.biomate.app.data.remote.SpecimenIdentification) : IdentifyResult()
    data class Error(val message: String) : IdentifyResult()
}

/** For the optional "Explain this result" narrative on a saved simulation trial - - no offline
 *  caching/queueing here (unlike full lesson generation), since this is a lightweight enrichment,
 *  same reasoning as illustrations/videos elsewhere in this file. */
sealed class TrialExplanationResult {
    data class Success(val explanation: String) : TrialExplanationResult()
    data class Error(val message: String) : TrialExplanationResult()
}

sealed class TutorResult {
    data class Success(val answer: String) : TutorResult()
    data class Error(val message: String) : TutorResult()
}

// --- Unified AI Tutor Models ---

/**
 * Common context for every BioMate AI request.
 */
data class BioMateAIContext(
    val learnerId: String? = null,
    val role: String = "tutor", // tutor, assistant, examiner
    val language: String = "English",
    val strand: String? = null,
    val subStrand: String? = null,
    val topic: String? = null,
    val contentSection: String? = null,
    val concept: String? = null,
    val simulation: String? = null,
    val simulationStage: String? = null,
    val simulationState: Map<String, Any>? = null,
    val learnerAction: String? = null,
    val learnerAnswer: String? = null,
    val correctAnswer: String? = null,
    val difficultyLevel: String? = "Standard",
    val masteryLevel: Double? = null,
    val previousErrors: List<String> = emptyList(),
    val question: String
)

/**
 * Structured response from BioMate AI.
 */
data class BioMateAIResponse(
    val answer: String,
    val keyConcepts: List<String> = emptyList(),
    val keyTerms: List<String> = emptyList(),
    val misconception: String? = null,
    val suggestedActivity: String? = null,
    val recommendedSimulation: String? = null,
    val recommendedDifficulty: String? = null,
    val translatedAnswer: String? = null,
    val followUpQuestions: List<String> = emptyList()
)

sealed class UnifiedTutorResult {
    data class Success(val response: BioMateAIResponse) : UnifiedTutorResult()
    data class Error(val message: String) : UnifiedTutorResult()
}
