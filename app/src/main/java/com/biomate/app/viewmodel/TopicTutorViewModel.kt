package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.curriculum.CurriculumTopic
import com.biomate.app.data.repository.BioMateAIContext
import com.biomate.app.data.repository.UnifiedTutorResult
import kotlinx.coroutines.launch

data class TopicTutorState(val loading: Boolean = false, val answer: String? = null, val error: String? = null)

class TopicTutorViewModel : ViewModel() {
    var state by mutableStateOf(TopicTutorState())
        private set

    /**
     * Uses the unified BioMate AI Service to answer topic-specific questions.
     */
    fun ask(topic: CurriculumTopic, question: String) {
        if (question.isBlank()) return
        state = TopicTutorState(loading = true)

        viewModelScope.launch {
            val context = BioMateAIContext(
                role = "tutor",
                topic = topic.title,
                strand = topic.section,
                contentSection = topic.summary,
                concept = topic.learningIndicator,
                question = question
            )

            // Fixed: Changed 'askBioMate' to 'askTutor' to match BioMateAIService implementation
            when (val result = AppContainer.aiService.askTutor(context)) {
                is UnifiedTutorResult.Success -> {
                    state = TopicTutorState(answer = result.response.answer)
                }
                is UnifiedTutorResult.Error -> {
                    state = TopicTutorState(error = result.message)
                }
            }
        }
    }
}
