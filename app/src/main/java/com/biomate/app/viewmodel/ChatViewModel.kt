package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.remote.Quiz
import com.biomate.app.data.remote.YouTubeItem
import com.biomate.app.data.repository.ImageResult
import com.biomate.app.data.repository.QuizResult
import com.biomate.app.data.repository.SimulationParams
import com.biomate.app.data.repository.SimulationResult
import com.biomate.app.data.repository.VideosResult
import com.google.gson.Gson
import kotlinx.coroutines.launch

val languageDifficultyOptions = listOf("Simple", "Standard", "Advanced")
val pedagogyStyleOptions = listOf(
    "Inquiry-based", "Project-based", "Experiential", "Demonstration", "Storytelling", "Debate"
)
private val autoGradableTypes = setOf("mcq", "true_false", "matching")

data class SimulationUiState(
    val topic: String = "",
    val culturalContext: String = "",
    val learnerAge: String = "",
    val learningObjective: String = "",
    val languageDifficulty: String = "Standard",
    val pedagogyStyle: String = "Inquiry-based",
    val isLoading: Boolean = false,
    val result: String? = null,
    val resultFromCache: Boolean = false,
    val resultQueued: Boolean = false,
    val error: String? = null,

    val imageLoading: Boolean = false,
    val imageBase64: String? = null,
    val imageError: String? = null,

    val videosLoading: Boolean = false,
    val videos: List<YouTubeItem> = emptyList(),
    val videosError: String? = null,

    val quizLoading: Boolean = false,
    val quiz: Quiz? = null,
    val quizError: String? = null,
    val quizAnswers: Map<Int, String> = emptyMap(),
    val quizSubmitted: Boolean = false,
    val quizScorePercent: Double? = null,

    val isSaving: Boolean = false,
    val savedLessonId: Long? = null
)

/**
 * Thin now - - almost every method just packages up the current UI state
 * into a request and hands it to SimulationRepository, then maps the
 * result back onto SimulationUiState. All the actual prompt-building,
 * caching, and offline-queueing logic lives in the repository, which is
 * what makes it possible to unit-test that logic without a ViewModel,
 * Compose, or Android at all.
 */
class ChatViewModel : ViewModel() {

    var uiState by mutableStateOf(SimulationUiState())
        private set

    private val gson = Gson()

    fun onTopicChanged(value: String) { uiState = uiState.copy(topic = value) }
    fun onCulturalContextChanged(value: String) { uiState = uiState.copy(culturalContext = value) }
    fun onLearnerAgeChanged(value: String) { uiState = uiState.copy(learnerAge = value) }
    fun onLearningObjectiveChanged(value: String) { uiState = uiState.copy(learningObjective = value) }
    fun onLanguageDifficultyChanged(value: String) { uiState = uiState.copy(languageDifficulty = value) }
    fun onPedagogyStyleChanged(value: String) { uiState = uiState.copy(pedagogyStyle = value) }

    fun generateSimulation(simplifiedLanguage: Boolean = false) {
        val topic = uiState.topic.trim()
        if (topic.isEmpty()) {
            uiState = uiState.copy(error = "Enter a biology topic first.")
            return
        }

        // A new generation invalidates any image/quiz/save tied to the
        // previous topic, so clear all of it rather than leaving stale
        // media or an out-of-sync "Saved" state attached to new text.
        uiState = uiState.copy(
            isLoading = true, error = null, result = null, resultFromCache = false, resultQueued = false,
            imageBase64 = null, imageError = null,
            videos = emptyList(), videosError = null,
            quiz = null, quizError = null, quizAnswers = emptyMap(), quizSubmitted = false, quizScorePercent = null,
            savedLessonId = null
        )

        val params = SimulationParams(
            topic = topic,
            culturalContext = uiState.culturalContext.trim(),
            learnerAge = uiState.learnerAge.trim(),
            learningObjective = uiState.learningObjective.trim(),
            languageDifficulty = uiState.languageDifficulty,
            pedagogyStyle = uiState.pedagogyStyle,
            simplifiedLanguage = simplifiedLanguage
        )

        viewModelScope.launch {
            when (val result = AppContainer.simulationRepository.generateSimulation(params)) {
                is SimulationResult.Success -> uiState = uiState.copy(
                    isLoading = false, result = result.text, resultFromCache = result.fromCache
                )
                is SimulationResult.Queued -> uiState = uiState.copy(
                    isLoading = false, resultQueued = true,
                    error = "You're offline and nothing matching is cached yet. This will generate automatically once you're back online."
                )
                is SimulationResult.Error -> uiState = uiState.copy(isLoading = false, error = result.message)
            }
        }
    }

    fun generateIllustration() {
        val topic = uiState.topic.trim()
        val sceneHint = uiState.result?.take(300) ?: ""
        if (topic.isEmpty()) return

        uiState = uiState.copy(imageLoading = true, imageError = null, imageBase64 = null)
        viewModelScope.launch {
            when (val result = AppContainer.simulationRepository.generateIllustration(topic, sceneHint)) {
                is ImageResult.Success -> uiState = uiState.copy(imageLoading = false, imageBase64 = result.base64)
                is ImageResult.Error -> uiState = uiState.copy(imageLoading = false, imageError = result.message)
            }
        }
    }

    fun findRelatedVideos() {
        val topic = uiState.topic.trim()
        if (topic.isEmpty()) return

        uiState = uiState.copy(videosLoading = true, videosError = null, videos = emptyList())
        viewModelScope.launch {
            when (val result = AppContainer.simulationRepository.findRelatedVideos(topic)) {
                is VideosResult.Success -> uiState = uiState.copy(videosLoading = false, videos = result.videos)
                is VideosResult.Error -> uiState = uiState.copy(videosLoading = false, videosError = result.message)
            }
        }
    }

    fun generateQuiz() {
        val topic = uiState.topic.trim()
        val lessonText = uiState.result
        if (topic.isEmpty() || lessonText.isNullOrBlank()) return

        uiState = uiState.copy(
            quizLoading = true, quizError = null, quiz = null,
            quizAnswers = emptyMap(), quizSubmitted = false, quizScorePercent = null
        )
        viewModelScope.launch {
            when (val result = AppContainer.simulationRepository.generateQuiz(topic, lessonText, uiState.languageDifficulty)) {
                is QuizResult.Success -> {
                    uiState = uiState.copy(quizLoading = false, quiz = result.quiz)
                    // Keep an already-saved lesson's quiz in sync rather than
                    // requiring the teacher to re-save after generating a quiz.
                    uiState.savedLessonId?.let { id ->
                        AppContainer.workspaceRepository.attachQuiz(id, gson.toJson(result.quiz))
                    }
                }
                is QuizResult.Error -> uiState = uiState.copy(quizLoading = false, quizError = result.message)
            }
        }
    }

    fun selectQuizAnswer(questionIndex: Int, answer: String) {
        if (uiState.quizSubmitted) return
        uiState = uiState.copy(quizAnswers = uiState.quizAnswers + (questionIndex to answer))
    }

    fun submitQuiz() {
        val quiz = uiState.quiz ?: return
        val autoGradable = quiz.questions.withIndex().filter { (_, q) -> q.type in autoGradableTypes }
        val correctCount = autoGradable.count { (index, q) -> uiState.quizAnswers[index] == q.correctAnswer }
        val scorePercent = if (autoGradable.isEmpty()) 0.0
            else (correctCount.toDouble() / autoGradable.size) * 100.0

        uiState = uiState.copy(quizSubmitted = true, quizScorePercent = scorePercent)
        viewModelScope.launch {
            AppContainer.analyticsRepository.recordQuizCompletion(scorePercent)
            AppContainer.learningRepository.recordQuizResult(uiState.topic, scorePercent)

            val insights = AppContainer.analyticsRepository.getInsights()
            AppContainer.gamificationRepository.recordQuizCompletion(scorePercent, insights.quizzesCompleted)
            AppContainer.gamificationRepository.checkTopicMastery(AppContainer.learningRepository.secureTopicsCount())
        }
    }

    fun saveToWorkspace() {
        val text = uiState.result ?: return
        uiState = uiState.copy(isSaving = true)

        val params = SimulationParams(
            topic = uiState.topic.trim(),
            culturalContext = uiState.culturalContext.trim(),
            learnerAge = uiState.learnerAge.trim(),
            learningObjective = uiState.learningObjective.trim(),
            languageDifficulty = uiState.languageDifficulty,
            pedagogyStyle = uiState.pedagogyStyle,
            simplifiedLanguage = false
        )
        val quizJson = uiState.quiz?.let { gson.toJson(it) }

        viewModelScope.launch {
            val id = AppContainer.workspaceRepository.saveLesson(params, text, uiState.imageBase64, quizJson)
            uiState = uiState.copy(isSaving = false, savedLessonId = id)
            val insights = AppContainer.analyticsRepository.getInsights()
            AppContainer.gamificationRepository.recordLessonSaved(insights.lessonsSaved)
        }
    }
}
