package com.biomate.app.data.local

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface LessonDao {
    @Insert
    suspend fun insert(lesson: LessonEntity): Long

    @Query("UPDATE lessons SET notes = :notes WHERE id = :id")
    suspend fun updateNotes(id: Long, notes: String)

    @Query("UPDATE lessons SET quizJson = :quizJson WHERE id = :id")
    suspend fun attachQuiz(id: Long, quizJson: String)

    @Delete
    suspend fun delete(lesson: LessonEntity)

    @Query("SELECT * FROM lessons WHERE id = :id")
    suspend fun getById(id: Long): LessonEntity?

    @Query("SELECT * FROM lessons ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<LessonEntity>>

    @Query("SELECT * FROM lessons WHERE topic LIKE '%' || :topicQuery || '%' ORDER BY createdAt DESC")
    fun observeByTopic(topicQuery: String): Flow<List<LessonEntity>>

    @Query("SELECT * FROM lessons ORDER BY createdAt DESC LIMIT :limit")
    fun observeRecent(limit: Int): Flow<List<LessonEntity>>
}

@Dao
interface TranslationDao {
    @Insert
    suspend fun insert(translation: TranslationEntity): Long

    @Query("SELECT * FROM translations ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<TranslationEntity>>

    @Query("SELECT * FROM translations WHERE id = :id")
    suspend fun getById(id: Long): TranslationEntity?
}

@Dao
interface HistoryDao {
    @Insert
    suspend fun insert(history: HistoryEntity)

    @Query("SELECT * FROM history ORDER BY createdAt DESC LIMIT :limit")
    fun observeRecent(limit: Int): Flow<List<HistoryEntity>>

    @Query("SELECT * FROM history WHERE type = 'simulation' AND paramsKey = :paramsKey ORDER BY createdAt DESC LIMIT 1")
    suspend fun findCachedSimulation(paramsKey: String): HistoryEntity?

    @Query("SELECT * FROM history WHERE type = 'translation' AND paramsKey = :paramsKey ORDER BY createdAt DESC LIMIT 1")
    suspend fun findCachedTranslation(paramsKey: String): HistoryEntity?
}

@Dao
interface FavoriteDao {
    @Insert
    suspend fun insert(favorite: FavoriteEntity)

    @Query("DELETE FROM favorites WHERE refType = :refType AND refId = :refId")
    suspend fun delete(refType: String, refId: Long)

    @Query("SELECT EXISTS(SELECT 1 FROM favorites WHERE refType = :refType AND refId = :refId)")
    fun observeIsFavorite(refType: String, refId: Long): Flow<Boolean>

    @Query("SELECT * FROM favorites ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<FavoriteEntity>>
}

@Dao
interface PendingRequestDao {
    @Insert
    suspend fun insert(request: PendingRequestEntity): Long

    @Query("SELECT * FROM pending_requests ORDER BY createdAt ASC")
    suspend fun getAll(): List<PendingRequestEntity>

    @Delete
    suspend fun delete(request: PendingRequestEntity)

    @Query("SELECT COUNT(*) FROM pending_requests")
    fun observeCount(): Flow<Int>
}

@Dao
interface UsageEventDao {
    @Insert
    suspend fun insert(event: UsageEventEntity)

    @Query("""
        SELECT label, COUNT(*) as count FROM usage_events
        WHERE eventType = 'topic_searched'
        GROUP BY label ORDER BY count DESC LIMIT :limit
    """)
    suspend fun topTopics(limit: Int): List<LabelCount>

    @Query("""
        SELECT label, COUNT(*) as count FROM usage_events
        WHERE eventType = 'language_used'
        GROUP BY label ORDER BY count DESC LIMIT :limit
    """)
    suspend fun topLanguages(limit: Int): List<LabelCount>

    @Query("SELECT AVG(value) FROM usage_events WHERE eventType = 'quiz_completed'")
    suspend fun averageQuizScore(): Double?

    @Query("SELECT COUNT(*) FROM usage_events WHERE eventType = 'quiz_completed'")
    suspend fun quizzesCompletedCount(): Int

    @Query("SELECT COUNT(*) FROM usage_events WHERE eventType = 'lesson_saved'")
    suspend fun lessonsSavedCount(): Int

    @Query("""
        SELECT label, COUNT(*) as count FROM usage_events
        WHERE eventType = 'error'
        GROUP BY label ORDER BY count DESC LIMIT :limit
    """)
    suspend fun topErrors(limit: Int): List<LabelCount>
}

/** Simple projection used by the GROUP BY aggregate queries above. */
data class LabelCount(val label: String, val count: Int)

@Dao
interface StudentProgressDao {
    @Query("SELECT * FROM student_progress WHERE topic = :topic")
    suspend fun getByTopic(topic: String): StudentProgressEntity?

    @Query("INSERT OR REPLACE INTO student_progress (topic, lastScore, averageScore, attempts, lastStudied, confidenceLevel, masteryLevel) VALUES (:topic, :lastScore, :averageScore, :attempts, :lastStudied, :confidenceLevel, :masteryLevel)")
    suspend fun upsert(topic: String, lastScore: Double, averageScore: Double, attempts: Int, lastStudied: Long, confidenceLevel: String, masteryLevel: String)

    @Query("SELECT * FROM student_progress ORDER BY averageScore ASC")
    fun observeAll(): Flow<List<StudentProgressEntity>>

    @Query("SELECT * FROM student_progress ORDER BY averageScore ASC LIMIT :limit")
    suspend fun weakestTopics(limit: Int): List<StudentProgressEntity>

    @Query("SELECT * FROM student_progress ORDER BY averageScore DESC LIMIT :limit")
    suspend fun strongestTopics(limit: Int): List<StudentProgressEntity>

    @Query("SELECT COUNT(*) FROM student_progress WHERE masteryLevel = 'Secure'")
    suspend fun secureTopicsCount(): Int
}

@Dao
interface ReviewScheduleDao {
    @Query("SELECT * FROM review_schedule WHERE topic = :topic")
    suspend fun getByTopic(topic: String): ReviewScheduleEntity?

    @Query("INSERT OR REPLACE INTO review_schedule (topic, nextReviewDate, reviewIntervalDays, lastScore) VALUES (:topic, :nextReviewDate, :reviewIntervalDays, :lastScore)")
    suspend fun upsert(topic: String, nextReviewDate: Long, reviewIntervalDays: Int, lastScore: Double)

    @Query("SELECT * FROM review_schedule WHERE nextReviewDate <= :nowMillis ORDER BY nextReviewDate ASC")
    fun observeDue(nowMillis: Long): Flow<List<ReviewScheduleEntity>>
}

@Dao
interface GamificationDao {
    @Query("SELECT * FROM gamification_state WHERE id = 0")
    fun observeState(): Flow<GamificationStateEntity?>

    @Query("SELECT * FROM gamification_state WHERE id = 0")
    suspend fun getState(): GamificationStateEntity?

    @Query("INSERT OR REPLACE INTO gamification_state (id, totalXp, currentStreak, longestStreak, lastActiveDate) VALUES (0, :totalXp, :currentStreak, :longestStreak, :lastActiveDate)")
    suspend fun upsert(totalXp: Int, currentStreak: Int, longestStreak: Int, lastActiveDate: String)

    @Insert
    suspend fun insertBadge(badge: BadgeEntity)

    @Query("SELECT badgeId FROM badges")
    suspend fun unlockedBadgeIds(): List<String>

    @Query("SELECT * FROM badges ORDER BY unlockedAt DESC")
    fun observeBadges(): Flow<List<BadgeEntity>>
}

@Dao
interface ClassroomDao {
    @Insert
    suspend fun insertClassroom(classroom: ClassroomEntity): Long

    @Query("SELECT * FROM classrooms ORDER BY createdAt DESC")
    fun observeClassrooms(): Flow<List<ClassroomEntity>>

    @Delete
    suspend fun deleteClassroom(classroom: ClassroomEntity)

    @Insert
    suspend fun insertAssignment(assignment: AssignmentEntity): Long

    @Query("SELECT * FROM assignments WHERE classroomId = :classroomId ORDER BY dueDate ASC")
    fun observeAssignments(classroomId: Long): Flow<List<AssignmentEntity>>

    @Delete
    suspend fun deleteAssignment(assignment: AssignmentEntity)
}

@Dao
interface SpecimenDao {
    @Insert
    suspend fun insert(specimen: SpecimenEntity): Long

    @Query("SELECT * FROM specimens ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<SpecimenEntity>>

    @Query("SELECT * FROM specimens ORDER BY createdAt DESC LIMIT :limit")
    fun observeRecent(limit: Int): Flow<List<SpecimenEntity>>

    @Delete
    suspend fun delete(specimen: SpecimenEntity)
}

@Dao
interface SimulationTrialDao {
    @Insert
    suspend fun insert(trial: SimulationTrialEntity): Long

    @Query("SELECT * FROM simulation_trials ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<SimulationTrialEntity>>

    @Query("SELECT * FROM simulation_trials WHERE simulationType = :type ORDER BY createdAt DESC")
    fun observeByType(type: String): Flow<List<SimulationTrialEntity>>

    @Query("UPDATE simulation_trials SET aiExplanation = :explanation WHERE id = :id")
    suspend fun attachExplanation(id: Long, explanation: String)

    @Delete
    suspend fun delete(trial: SimulationTrialEntity)
}
