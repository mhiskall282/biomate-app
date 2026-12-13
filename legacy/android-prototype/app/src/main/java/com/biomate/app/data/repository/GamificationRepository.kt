package com.biomate.app.data.repository

import com.biomate.app.data.local.BadgeEntity
import com.biomate.app.data.local.GamificationDao
import com.biomate.app.data.local.GamificationStateEntity
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

data class BadgeInfo(val id: String, val title: String, val description: String)
data class WeeklyChallenge(val topic: String, val bonusXp: Int)

/**
 * XP, streaks, and badges for whoever is using this device. Deliberately
 * excludes leaderboards - - ranking against other learners needs a
 * backend with real accounts (see README's Security & scaling section);
 * a "leaderboard" of one device would just be misleading.
 */
class GamificationRepository(private val gamificationDao: GamificationDao) {

    companion object {
        val CATALOG = listOf(
            BadgeInfo("first_lesson", "First Steps", "Saved your first lesson to Workspace"),
            BadgeInfo("perfect_score", "Perfect Score", "Scored 100% on a quiz"),
            BadgeInfo("streak_7", "Week Strong", "Used BioMate 7 days in a row"),
            BadgeInfo("quiz_marathon", "Quiz Marathon", "Completed 10 quizzes"),
            BadgeInfo("topic_master", "Topic Master", "Reached secure mastery on 3 topics")
        )
        private val dateFormat = SimpleDateFormat("yyyy-MM-dd", Locale.US)
    }

    fun observeState(): Flow<GamificationStateEntity> =
        gamificationDao.observeState().map { it ?: GamificationStateEntity() }

    fun observeBadges(): Flow<List<BadgeEntity>> = gamificationDao.observeBadges()

    /** Call once per app session - - advances or resets the daily streak. */
    suspend fun recordDailyActivity() {
        val today = dateFormat.format(Date())
        val state = gamificationDao.getState() ?: GamificationStateEntity()
        if (state.lastActiveDate == today) return // already counted today

        val newStreak = if (state.lastActiveDate.isEmpty()) {
            1
        } else {
            val lastDate = runCatching { dateFormat.parse(state.lastActiveDate) }.getOrNull()
            if (lastDate == null) 1 else {
                val cal = Calendar.getInstance().apply { time = lastDate; add(Calendar.DAY_OF_YEAR, 1) }
                if (dateFormat.format(cal.time) == today) state.currentStreak + 1 else 1
            }
        }
        val newLongest = maxOf(state.longestStreak, newStreak)
        gamificationDao.upsert(state.totalXp, newStreak, newLongest, today)
        if (newStreak >= 7) unlock("streak_7")
    }

    suspend fun recordQuizCompletion(scorePercent: Double, totalQuizzesCompletedSoFar: Int) {
        val xp = (scorePercent / 5).toInt().coerceAtLeast(2)
        awardXp(xp)
        if (scorePercent >= 100.0) unlock("perfect_score")
        if (totalQuizzesCompletedSoFar >= 10) unlock("quiz_marathon")
    }

    suspend fun recordLessonSaved(totalLessonsSavedSoFar: Int) {
        awardXp(15)
        if (totalLessonsSavedSoFar >= 1) unlock("first_lesson")
    }

    /** A small flat reward for genuinely interacting with an interactive simulation (not tied to any badge). */
    suspend fun recordSimulationExplored() = awardXp(5)

    /** A larger reward for correctly completing an interactive simulation activity (e.g. the Mitosis ordering task). */
    suspend fun recordSimulationCompleted(success: Boolean) = awardXp(if (success) 20 else 5)

    suspend fun checkTopicMastery(secureTopicsCount: Int) {
        if (secureTopicsCount >= 3) unlock("topic_master")
    }

    /** A deterministic, rotating "this week's" suggested topic - - no server needed to vary it weekly. */
    fun weeklyChallenge(): WeeklyChallenge {
        val weekOfYear = Calendar.getInstance().get(Calendar.WEEK_OF_YEAR)
        val topics = listOf("Osmosis", "Photosynthesis", "DNA Replication", "Ecosystems", "Genetics", "Respiration", "Homeostasis")
        return WeeklyChallenge(topic = topics[weekOfYear % topics.size], bonusXp = 25)
    }

    private suspend fun awardXp(amount: Int) {
        val state = gamificationDao.getState() ?: GamificationStateEntity()
        gamificationDao.upsert(state.totalXp + amount, state.currentStreak, state.longestStreak, state.lastActiveDate)
    }

    private suspend fun unlock(id: String) {
        if (id !in gamificationDao.unlockedBadgeIds()) {
            gamificationDao.insertBadge(BadgeEntity(badgeId = id, unlockedAt = System.currentTimeMillis()))
        }
    }
}
