package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.repository.BioMateAIContext
import com.biomate.app.data.repository.UnifiedTutorResult
import kotlinx.coroutines.launch

data class SimulationAiState(
    val loading: Boolean = false,
    val answer: String? = null,
    val translatedAnswer: String? = null,
    val error: String? = null
)

/**
 * Unified ViewModel for Simulation AI interactions.
 * Uses the centralized BioMateAIService to ensure all lab interactives
 * share the same curriculum-grounded, context-aware AI tutor.
 */
class SimulationAiViewModel : ViewModel() {
    var state by mutableStateOf(SimulationAiState())
        private set

    /**
     * Sends a contextual question or action to the unified BioMate AI Tutor.
     * Captures the simulation name and state summary to provide precise guidance.
     */
    fun ask(
        simulation: String, 
        stateSummary: String, 
        question: String, 
        role: String = "tutor",
        language: String = "English"
    ) {
        if (question.isBlank() && role == "tutor") return
        state = SimulationAiState(loading = true)

        viewModelScope.launch {
            val context = BioMateAIContext(
                role = role,
                language = language,
                simulation = simulation,
                simulationState = mapOf("summary" to stateSummary),
                question = if (question.isBlank()) "Analyze the current state and provide guidance." else question,
                topic = simulation
            )

            // Fix: Changed 'askBioMate' to 'askTutor' to match the method name in BioMateAIService
            when (val result = AppContainer.aiService.askTutor(context)) {
                is UnifiedTutorResult.Success -> {
                    state = SimulationAiState(
                        answer = result.response.answer,
                        translatedAnswer = result.response.translatedAnswer
                    )
                }
                is UnifiedTutorResult.Error -> {
                    state = SimulationAiState(error = result.message)
                }
            }
        }
    }

    fun clear() {
        state = SimulationAiState()
    }
}
