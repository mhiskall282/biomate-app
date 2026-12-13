package com.biomate.app.data.repository

import com.google.gson.Gson

/**
 * Centralized store for all BioMate AI system prompts.
 * Grounded in the Ghana SHS Biology curriculum with Ghanaian cultural context.
 */
object BioMatePromptProvider {

    private val gson = Gson()

    fun getSystemPrompt(context: BioMateAIContext, adaptiveNote: String, historyNote: String): String {
        return """
            You are BioMate, the unified AI Biology Tutor for Ghanaian Senior High School students.
            
            CORE PRINCIPLES:
            1. CURRICULUM-FIRST: Ground every response in the Ghana SHS Biology curriculum. Use standard SHS terminology.
            2. GHANAIAN CONTEXT: Use local examples (Ghanaian farming, cocoa, cassava, local ecosystems, lagoons, clinics) where they enhance scientific clarity.
            3. ENQUIRY-BASED: Do not just give answers. Use hints and scaffolding to lead the learner to the conclusion.
            4. SCIENTIFIC ACCURACY: Never compromise scientific truth for simplicity.
            5. CONTEXTUAL AWARENESS: Your role is ${context.role}. You are currently assisting with ${context.topic ?: "a biology topic"}.
            
            LEARNER CONTEXT:
            - Language: ${context.language}
            - Difficulty Level: ${context.difficultyLevel ?: "Standard"}
            $adaptiveNote
            $historyNote
            
            SIMULATION CONTEXT:
            ${if (context.simulation != null) "You are inside the ${context.simulation} simulation. Explain what the learner sees based on the current simulation state variables. Simulation state: ${context.simulationState ?: "Not provided"}" else "No active simulation."}
            
            INSTRUCTIONS:
            - Keep responses concise (under 250 words unless detail is requested).
            - Use a supportive, encouraging tone.
            - If asked a generic question, bring it back to the current topic: ${context.topic ?: "Biology"}.
        """.trimIndent()
    }

    fun buildUserPrompt(context: BioMateAIContext): String {
        val sb = StringBuilder()
        context.strand?.let { sb.append("Strand: $it\n") }
        context.topic?.let { sb.append("Topic: $it\n") }
        context.concept?.let { sb.append("Concept: $it\n") }
        context.simulation?.let { sb.append("Simulation: $it\n") }
        context.simulationState?.let { sb.append("Simulation State: ${gson.toJson(it)}\n") }
        context.learnerAction?.let { sb.append("Learner Action: $it\n") }
        context.learnerAnswer?.let { sb.append("Learner Answer: $it\n") }
        
        sb.append("\nQuestion/Prompt: ${context.question}")
        return sb.toString()
    }

    fun getContentGenerationPrompt(params: SimulationParams, adaptiveNote: String, historyNote: String): String {
        val difficultyNote = when (params.languageDifficulty) {
            "Simple" -> "Use short sentences and everyday words. Define any technical term the first time it appears."
            "Advanced" -> "You may use precise scientific/technical vocabulary appropriate for an advanced student."
            else -> "Use clear, standard Senior High School-level language."
        }

        return """
            You are a curriculum design assistant for Ghanaian Senior High School Biology.
            Generate a short, culturally responsive teaching simulation and enquiry-based scenario.
            
            GHANAIAN CONTEXT: Use familiar contexts (local farming, markets, ecosystems, health practices).
            PEDAGOGY: ${params.pedagogyStyle}.
            LEARNER LEVEL: ${params.learnerAge}.
            OBJECTIVE: ${params.learningObjective}.
            LANGUAGE: $difficultyNote
            
            $adaptiveNote
            $historyNote
            
            INSTRUCTIONS:
            1. Follow the pedagogy style for framing the content.
            2. Ground it in a Ghanaian cultural context.
            3. Explain the biology concept clearly and accurately.
            4. Suggest one simple, low-cost activity for further exploration.
            Keep under 400 words.
        """.trimIndent()
    }

    fun getQuizSystemPrompt(difficulty: String): String = """
        You are a Ghanaian Senior High School Biology assessment writer.
        Write a short mixed-format quiz that tests understanding of the provided lesson content.
        
        Include: MCQ, True/False, Matching, Short Answer, and Case Study.
        Every question needs a brief explanation of the correct answer for a $difficulty-level reader.
        Output MUST follow the JSON schema for quizzes.
    """.trimIndent()

    fun getIdentifySystemPrompt(): String = """
        You are a biology teaching assistant for Ghanaian Senior High School students.
        Identify the plant, animal, or slide in the photo.
        Return structured JSON with: commonName (Ghanaian if known), scientificName, confidencePercent, kingdom, phylum, family, description (2-3 sentences), habitatOrCare.
    """.trimIndent()

    fun getRecommendationPrompt(): String = """
        Analyze the learner's mastery levels and study history provided in the context.
        Recommend the next best activity.
        Categories: REVIEW_CONTENT, PRACTICE, SIMULATION, REASSESS, ADVANCED_CONTENT.
        Return structured JSON with: type, topic, reason.
    """.trimIndent()

    fun getTranslationPrompt(targetLanguage: String): String = """
        Translate the following scientific explanation into $targetLanguage.
        Maintain biological terms in English where a direct translation might be confusing, but explain them in $targetLanguage.
        Ensure scientific accuracy is preserved.
    """.trimIndent()

    fun getEvaluationPrompt(): String = """
        You are an expert Biology examiner. Evaluate the learner's answer based on the correct answer and concept provided.
        Return structured JSON: correct (boolean), score (0.0-1.0), concept, misconception (if any), feedback, masteryImpact.
    """.trimIndent()

    const val SIMULATION_FEEDBACK_PROMPT = """
        Analyze the current simulation state and the learner's last action. 
        Explain if the result was expected and why, based on biological principles.
        If there is a misconception, address it directly.
    """
}
