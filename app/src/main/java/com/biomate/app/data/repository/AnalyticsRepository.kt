package com.biomate.app.data.repository

import com.biomate.app.data.local.LabelCount
import com.biomate.app.data.local.UsageEventDao
import com.biomate.app.data.local.UsageEventEntity

/**
 * On-device-only usage insights. IMPORTANT: everything here is read from
 * the local Room database on this one phone - - there is no server this
 * reports to, so "most searched topics" reflects this device's history
 * alone, not usage across every teacher's phone. Turning this into real
 * cross-device analytics would require sending these events to a backend
 * (see the Security section in README.md, which covers the same backend
 * trade-off this would need).
 */
class AnalyticsRepository(private val usageEventDao: UsageEventDao) {

    data class Insights(
        val topTopics: List<LabelCount>,
        val topLanguages: List<LabelCount>,
        val averageQuizScore: Double?,
        val quizzesCompleted: Int,
        val lessonsSaved: Int,
        val topErrors: List<LabelCount>
    )

    suspend fun getInsights(): Insights = Insights(
        topTopics = usageEventDao.topTopics(5),
        topLanguages = usageEventDao.topLanguages(5),
        averageQuizScore = usageEventDao.averageQuizScore(),
        quizzesCompleted = usageEventDao.quizzesCompletedCount(),
        lessonsSaved = usageEventDao.lessonsSavedCount(),
        topErrors = usageEventDao.topErrors(3)
    )

    suspend fun recordQuizCompletion(scorePercent: Double) {
        usageEventDao.insert(
            UsageEventEntity(
                eventType = "quiz_completed",
                label = "quiz",
                value = scorePercent,
                createdAt = System.currentTimeMillis()
            )
        )
    }
}
