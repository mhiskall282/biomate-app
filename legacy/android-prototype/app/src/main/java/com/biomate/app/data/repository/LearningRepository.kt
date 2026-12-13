package com.biomate.app.data.repository

import com.biomate.app.data.local.ReviewScheduleDao
import com.biomate.app.data.local.ReviewScheduleEntity
import com.biomate.app.data.local.StudentProgressDao
import com.biomate.app.data.local.StudentProgressEntity
import kotlinx.coroutines.flow.Flow
import java.util.concurrent.TimeUnit

data class Recommendation(val topic: String, val reason: String)

/**
 * Adaptive learning + spaced repetition for whoever is using this device.
 * See the scope note on StudentProgressEntity in Entities.kt: this tracks
 * one learner per install, not a class of students.
 *
 * This is the piece that makes the AI's behavior actually change based on
 * past performance rather than just logging it - - see
 * buildAdaptivePromptContext, which SimulationRepository folds directly
 * into the system prompt for a topic the learner has struggled with.
 */
class LearningRepository(
    private val studentProgressDao: StudentProgressDao,
    private val reviewScheduleDao: ReviewScheduleDao
) {
    /** Call this every time a quiz is scored, whether from Simulate or a saved Lesson's review. */
    suspend fun recordQuizResult(topic: String, scorePercent: Double) {
        val existing = studentProgressDao.getByTopic(topic)
        val newAttempts = (existing?.attempts ?: 0) + 1
        val newAverage = if (existing == null) scorePercent
            else (existing.averageScore * existing.attempts + scorePercent) / newAttempts

        val confidence = when {
            newAttempts < 2 -> "Low"
            kotlin.math.abs(scorePercent - newAverage) <= 15 -> "High"
            else -> "Medium"
        }
        val mastery = when {
            newAverage >= 85 -> "Secure"
            newAverage >= 60 -> "Developing"
            else -> "Low"
        }

        studentProgressDao.upsert(
            topic = topic,
            lastScore = scorePercent,
            averageScore = newAverage,
            attempts = newAttempts,
            lastStudied = System.currentTimeMillis(),
            confidenceLevel = confidence,
            masteryLevel = mastery
        )

        scheduleNextReview(topic, scorePercent)
    }

    /**
     * The spaced-repetition interval algorithm: a strong review roughly
     * doubles how long until the next one, a decent review just adds a
     * few days, and a poor review resets to daily review.
     */
    private suspend fun scheduleNextReview(topic: String, scorePercent: Double) {
        val existing = reviewScheduleDao.getByTopic(topic)
        val currentInterval = existing?.reviewIntervalDays ?: 1
        val newInterval = when {
            scorePercent > 90 -> (currentInterval * 2).coerceAtLeast(2)
            scorePercent > 70 -> currentInterval + 3
            else -> 1
        }
        val nextReviewDate = System.currentTimeMillis() + TimeUnit.DAYS.toMillis(newInterval.toLong())
        reviewScheduleDao.upsert(topic, nextReviewDate, newInterval, scorePercent)
    }

    suspend fun getProgress(topic: String): StudentProgressEntity? = studentProgressDao.getByTopic(topic)

    suspend fun secureTopicsCount(): Int = studentProgressDao.secureTopicsCount()

    fun observeAllProgress(): Flow<List<StudentProgressEntity>> = studentProgressDao.observeAll()

    fun observeDueReviews(): Flow<List<ReviewScheduleEntity>> =
        reviewScheduleDao.observeDue(System.currentTimeMillis())

    suspend fun getRecommendation(): Recommendation? {
        val weakest = studentProgressDao.weakestTopics(1).firstOrNull() ?: return null
        val reason = when (weakest.masteryLevel) {
            "Low" -> "You scored ${weakest.lastScore.toInt()}% last time — let's strengthen this before moving on."
            "Developing" -> "You're making progress here (${weakest.averageScore.toInt()}% average) — a bit more practice will secure it."
            else -> "A quick refresher keeps this one sharp."
        }
        return Recommendation(topic = weakest.topic, reason = reason)
    }

    /**
     * Folded directly into SimulationRepository's system prompt for the
     * requested topic - - this is what makes the AI actually remediate a
     * weak topic instead of repeating the same explanation, per the
     * "Student B" example: revisit prerequisites in simpler terms rather
     * than plowing ahead.
     */
    suspend fun buildAdaptivePromptContext(topic: String): String {
        val progress = studentProgressDao.getByTopic(topic) ?: return ""
        return when (progress.masteryLevel) {
            "Low" -> "ADAPTIVE NOTE: This learner has struggled with \"$topic\" before " +
                "(average score ${progress.averageScore.toInt()}% over ${progress.attempts} attempt(s)). " +
                "Before introducing new material, briefly revisit the most foundational " +
                "prerequisite idea in plain language, use a concrete analogy before any " +
                "abstract definition, and keep this explanation a little simpler than usual."
            "Developing" -> "ADAPTIVE NOTE: This learner is making progress on \"$topic\" " +
                "(average score ${progress.averageScore.toInt()}%) but hasn't fully secured it - - " +
                "reinforce the core idea clearly before extending it."
            else -> "" // "Secure" mastery: no special handling, teach normally
        }
    }

    /**
     * The "AI tutor memory" feature: a short summary of this learner's
     * standing across topics, folded into prompts alongside the
     * topic-specific adaptive note above so the AI has a sense of the
     * learner's broader history, not just this one topic.
     */
    suspend fun buildLearnerProfileContext(): String {
        val weak = studentProgressDao.weakestTopics(2).filter { it.masteryLevel != "Secure" }
        if (weak.isEmpty()) return ""
        val summary = weak.joinToString("; ") { "${it.topic} (${it.masteryLevel.lowercase()}, ${it.averageScore.toInt()}% avg)" }
        return "LEARNER HISTORY: this learner's weaker tracked topics so far: $summary."
    }
}
