package com.culturalbio.app.learning

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase

@Dao
interface LearningDao {
    @Query("SELECT * FROM topic_progress")
    suspend fun allProgress(): List<TopicProgressEntity>

    @Query("SELECT * FROM topic_progress WHERE topicId = :topicId LIMIT 1")
    suspend fun progress(topicId: String): TopicProgressEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProgress(progress: TopicProgressEntity)

    @Insert
    suspend fun insertAttempt(attempt: QuestionAttemptEntity)

    @Query("SELECT * FROM question_attempts WHERE topicId = :topicId ORDER BY attemptedAt DESC")
    suspend fun attempts(topicId: String): List<QuestionAttemptEntity>

    @Query("SELECT concept, COUNT(*) AS attempts, SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) AS correct FROM question_attempts GROUP BY concept")
    suspend fun conceptStats(): List<ConceptStatsRow>
}

data class ConceptStatsRow(
    val concept: String,
    val attempts: Int,
    val correct: Int
)

@Database(
    entities = [TopicProgressEntity::class, QuestionAttemptEntity::class],
    version = 1,
    exportSchema = false
)
abstract class LearningDatabase : RoomDatabase() {
    abstract fun learningDao(): LearningDao

    companion object {
        @Volatile private var INSTANCE: LearningDatabase? = null

        fun get(context: Context): LearningDatabase =
            INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    LearningDatabase::class.java,
                    "biomate_learning.db"
                ).build().also { INSTANCE = it }
            }
    }
}
