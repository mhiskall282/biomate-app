package com.culturalbio.app.learning

import androidx.room.Entity
import androidx.room.PrimaryKey

data class CurriculumTopic(
    val id: String,
    val week: Int,
    val strand: String,
    val subStrand: String,
    val title: String,
    val source: String,
    val content: String
)

data class ContentSection(
    val title: String,
    val body: String
)

data class TopicConcept(
    val name: String,
    val mastery: Int = 0
)

data class AssessmentQuestion(
    val id: String,
    val topicId: String,
    val concept: String,
    val difficulty: Int,
    val type: String,
    val question: String,
    val options: List<String> = emptyList(),
    val answer: String,
    val explanation: String
)

@Entity(tableName = "topic_progress")
data class TopicProgressEntity(
    @PrimaryKey val topicId: String,
    val completion: Int = 0,
    val mastery: Int = 0,
    val xp: Int = 0,
    val attempts: Int = 0,
    val correct: Int = 0,
    val total: Int = 0,
    val timeSpentSeconds: Long = 0,
    val streak: Int = 0,
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "question_attempts")
data class QuestionAttemptEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val topicId: String,
    val questionId: String,
    val concept: String,
    val difficulty: Int,
    val correct: Boolean,
    val timeSpentSeconds: Long,
    val attemptedAt: Long = System.currentTimeMillis()
)

data class ConceptPerformance(
    val concept: String,
    val attempts: Int,
    val correct: Int,
    val mastery: Int
)

data class LearningRecommendation(
    val title: String,
    val reason: String,
    val action: RecommendationAction
)

enum class RecommendationAction {
    REVIEW_CONTENT,
    PRACTICE,
    SIMULATION,
    ADVANCED_ASSESSMENT,
    COMPLETE_TOPIC
}

data class LearnerDashboard(
    val overallMastery: Int,
    val xp: Int,
    val level: Int,
    val completedTopics: Int,
    val totalTopics: Int,
    val strongAreas: List<ConceptPerformance>,
    val weakAreas: List<ConceptPerformance>,
    val recommendation: LearningRecommendation?
)

fun xpToLevel(xp: Int): Int = (xp / 500) + 1
