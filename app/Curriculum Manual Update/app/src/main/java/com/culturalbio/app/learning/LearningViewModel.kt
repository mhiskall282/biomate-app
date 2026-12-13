package com.culturalbio.app.learning

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class LearningViewModel(application: Application) : AndroidViewModel(application) {
    private val curriculum = CurriculumRepository(application)
    private val dao = LearningDatabase.get(application).learningDao()
    private val assessmentRepository = AssessmentRepository()

    private val _topics = MutableStateFlow<List<CurriculumTopic>>(emptyList())
    val topics: StateFlow<List<CurriculumTopic>> = _topics.asStateFlow()

    private val _progress = MutableStateFlow<Map<String, TopicProgressEntity>>(emptyMap())
    val progress: StateFlow<Map<String, TopicProgressEntity>> = _progress.asStateFlow()

    private val _selectedTopic = MutableStateFlow<CurriculumTopic?>(null)
    val selectedTopic: StateFlow<CurriculumTopic?> = _selectedTopic.asStateFlow()

    private val _questions = MutableStateFlow<List<AssessmentQuestion>>(emptyList())
    val questions: StateFlow<List<AssessmentQuestion>> = _questions.asStateFlow()

    private val _questionIndex = MutableStateFlow(0)
    val questionIndex: StateFlow<Int> = _questionIndex.asStateFlow()

    private val _loadingAssessment = MutableStateFlow(false)
    val loadingAssessment: StateFlow<Boolean> = _loadingAssessment.asStateFlow()

    private val _assessmentError = MutableStateFlow<String?>(null)
    val assessmentError: StateFlow<String?> = _assessmentError.asStateFlow()

    private val _selectedAnswer = MutableStateFlow<String?>(null)
    val selectedAnswer: StateFlow<String?> = _selectedAnswer.asStateFlow()

    private val _feedback = MutableStateFlow<String?>(null)
    val feedback: StateFlow<String?> = _feedback.asStateFlow()

    private var quizStartedAt = 0L

    init {
        _topics.value = curriculum.topics()
        refreshProgress()
    }

    fun selectTopic(id: String) {
        _selectedTopic.value = curriculum.topic(id)
        _questions.value = emptyList()
        _questionIndex.value = 0
        _feedback.value = null
    }

    fun topicSections(topic: CurriculumTopic): List<ContentSection> = curriculum.sections(topic)

    fun refreshProgress() {
        viewModelScope.launch {
            _progress.value = dao.allProgress().associateBy { it.topicId }
        }
    }

    fun startAssessment() {
        val topic = _selectedTopic.value ?: return
        _loadingAssessment.value = true
        _assessmentError.value = null
        _feedback.value = null
        quizStartedAt = System.currentTimeMillis()
        viewModelScope.launch {
            try {
                val generated = try { assessmentRepository.generate(topic) } catch (_: Exception) { assessmentRepository.fallback(topic) }
                _questions.value = generated
                _questionIndex.value = 0
                _selectedAnswer.value = null
            } catch (e: Exception) {
                _assessmentError.value = e.message ?: "Assessment generation failed."
            } finally {
                _loadingAssessment.value = false
            }
        }
    }

    fun chooseAnswer(answer: String) {
        val question = _questions.value.getOrNull(_questionIndex.value) ?: return
        if (_selectedAnswer.value != null) return
        _selectedAnswer.value = answer
        val correct = question.type != "SHORT" && answer.trim().equals(question.answer.trim(), ignoreCase = true)
        _feedback.value = if (correct) "Correct. ${question.explanation}" else "Review this concept. ${question.explanation}"
        recordAttempt(question, correct)
    }

    fun submitShortAnswer(answer: String) {
        val question = _questions.value.getOrNull(_questionIndex.value) ?: return
        if (_selectedAnswer.value != null) return
        val correct = answer.trim().length >= 15 && question.answer.isNotBlank() && question.answer.split(" ").take(3).all { word -> answer.contains(word, ignoreCase = true) }
        _selectedAnswer.value = answer
        _feedback.value = if (correct) "Your answer shows evidence of understanding. ${question.explanation}" else "Use the source content to strengthen your answer. ${question.explanation}"
        recordAttempt(question, correct)
    }

    fun nextQuestion() {
        if (_questionIndex.value < _questions.value.lastIndex) {
            _questionIndex.value += 1
            _selectedAnswer.value = null
            _feedback.value = null
            quizStartedAt = System.currentTimeMillis()
        }
    }

    private fun recordAttempt(question: AssessmentQuestion, correct: Boolean) {
        viewModelScope.launch {
            val previous = dao.progress(question.topicId) ?: TopicProgressEntity(question.topicId)
            val total = previous.total + 1
            val right = previous.correct + if (correct) 1 else 0
            val mastery = AdaptiveLearningEngine.mastery(right, total)
            val updated = previous.copy(
                completion = maxOf(previous.completion, if (_questionIndex.value == _questions.value.lastIndex) 100 else 50),
                mastery = mastery,
                xp = previous.xp + if (correct) 20 + question.difficulty * 5 else 5,
                attempts = previous.attempts + 1,
                correct = right,
                total = total,
                timeSpentSeconds = previous.timeSpentSeconds + ((System.currentTimeMillis() - quizStartedAt) / 1000L),
                updatedAt = System.currentTimeMillis()
            )
            dao.insertAttempt(QuestionAttemptEntity(topicId = question.topicId, questionId = question.id, concept = question.concept, difficulty = question.difficulty, correct = correct, timeSpentSeconds = ((System.currentTimeMillis() - quizStartedAt) / 1000L)))
            dao.upsertProgress(updated)
            _progress.value = dao.allProgress().associateBy { it.topicId }
        }
    }

    suspend fun dashboard(): LearnerDashboard {
        val progressRows = dao.allProgress()
        val topicCount = _topics.value.size
        val overall = if (progressRows.isEmpty()) 0 else progressRows.map { it.mastery }.average().toInt()
        val xp = progressRows.sumOf { it.xp }
        val weak = dao.conceptStats().map { ConceptPerformance(it.concept, it.attempts, it.correct, AdaptiveLearningEngine.mastery(it.correct, it.attempts)) }.filter { it.attempts >= 2 && it.mastery < 70 }.sortedBy { it.mastery }
        val strong = dao.conceptStats().map { ConceptPerformance(it.concept, it.attempts, it.correct, AdaptiveLearningEngine.mastery(it.correct, it.attempts)) }.filter { it.attempts >= 2 && it.mastery >= 80 }.sortedByDescending { it.mastery }
        val recommendation = _topics.value.firstOrNull()?.let { AdaptiveLearningEngine.recommendation(overall, weak, it) }
        return LearnerDashboard(overall, xp, xpToLevel(xp), progressRows.count { it.completion >= 100 }, topicCount, strong.take(3), weak.take(3), recommendation)
    }
}
