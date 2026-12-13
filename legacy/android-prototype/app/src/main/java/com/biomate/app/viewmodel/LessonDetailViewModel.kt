package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.local.LessonEntity
import com.biomate.app.data.remote.Quiz
import com.google.gson.Gson
import kotlinx.coroutines.launch
import java.io.File

private val autoGradableTypes = setOf("mcq", "true_false", "matching")

/** A one-shot wrapper so re-exporting the same lesson twice in a row still
 *  triggers a fresh share prompt (two File objects with an identical path
 *  are `equal()`, so a raw File alone wouldn't reliably re-trigger a
 *  LaunchedEffect keyed on it). */
data class ExportEvent(val file: File, val nonce: Long = System.nanoTime())

data class LessonDetailUiState(
    val lesson: LessonEntity? = null,
    val notes: String = "",
    val isFavorite: Boolean = false,
    val quiz: Quiz? = null,
    val quizAnswers: Map<Int, String> = emptyMap(),
    val quizSubmitted: Boolean = false,
    val quizScorePercent: Double? = null,
    val isExporting: Boolean = false,
    val exportEvent: ExportEvent? = null,
    val deleted: Boolean = false
)

class LessonDetailViewModel : ViewModel() {

    var uiState by mutableStateOf(LessonDetailUiState())
        private set

    private val gson = Gson()

    fun load(lessonId: Long) {
        viewModelScope.launch {
            val lesson = AppContainer.workspaceRepository.getLesson(lessonId) ?: return@launch
            val quiz = lesson.quizJson?.let { json ->
                runCatching { gson.fromJson(json, Quiz::class.java) }.getOrNull()
            }
            uiState = uiState.copy(lesson = lesson, notes = lesson.notes, quiz = quiz)
        }
        viewModelScope.launch {
            AppContainer.workspaceRepository.observeIsFavorite("lesson", lessonId).collect { fav ->
                uiState = uiState.copy(isFavorite = fav)
            }
        }
    }

    fun onNotesChanged(value: String) { uiState = uiState.copy(notes = value) }

    fun saveNotes() {
        val id = uiState.lesson?.id ?: return
        viewModelScope.launch { AppContainer.workspaceRepository.updateNotes(id, uiState.notes) }
    }

    fun toggleFavorite() {
        val lesson = uiState.lesson ?: return
        viewModelScope.launch {
            AppContainer.workspaceRepository.setFavorite("lesson", lesson.id, lesson.topic, !uiState.isFavorite)
        }
    }

    fun selectQuizAnswer(index: Int, answer: String) {
        if (uiState.quizSubmitted) return
        uiState = uiState.copy(quizAnswers = uiState.quizAnswers + (index to answer))
    }

    fun submitQuiz() {
        val quiz = uiState.quiz ?: return
        val lessonTopic = uiState.lesson?.topic ?: return
        val autoGradable = quiz.questions.withIndex().filter { (_, q) -> q.type in autoGradableTypes }
        val correct = autoGradable.count { (index, q) -> uiState.quizAnswers[index] == q.correctAnswer }
        val score = if (autoGradable.isEmpty()) 0.0 else (correct.toDouble() / autoGradable.size) * 100.0
        uiState = uiState.copy(quizSubmitted = true, quizScorePercent = score)
        viewModelScope.launch {
            AppContainer.analyticsRepository.recordQuizCompletion(score)
            AppContainer.learningRepository.recordQuizResult(lessonTopic, score)

            val insights = AppContainer.analyticsRepository.getInsights()
            AppContainer.gamificationRepository.recordQuizCompletion(score, insights.quizzesCompleted)
            AppContainer.gamificationRepository.checkTopicMastery(AppContainer.learningRepository.secureTopicsCount())
        }
    }

    fun exportPdf() {
        val lesson = uiState.lesson ?: return
        uiState = uiState.copy(isExporting = true)
        viewModelScope.launch {
            val file = AppContainer.workspaceRepository.exportLessonToPdf(lesson)
            uiState = uiState.copy(isExporting = false, exportEvent = ExportEvent(file))
        }
    }

    fun deleteLesson() {
        val lesson = uiState.lesson ?: return
        viewModelScope.launch {
            AppContainer.workspaceRepository.deleteLesson(lesson)
            uiState = uiState.copy(deleted = true)
        }
    }
}
