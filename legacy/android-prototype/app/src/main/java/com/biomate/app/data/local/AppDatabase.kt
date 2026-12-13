package com.biomate.app.data.local

import androidx.room.Database
import androidx.room.RoomDatabase

@Database(
    entities = [
        LessonEntity::class,
        TranslationEntity::class,
        HistoryEntity::class,
        FavoriteEntity::class,
        PendingRequestEntity::class,
        UsageEventEntity::class,
        StudentProgressEntity::class,
        ReviewScheduleEntity::class,
        GamificationStateEntity::class,
        BadgeEntity::class,
        ClassroomEntity::class,
        AssignmentEntity::class,
        SpecimenEntity::class,
        SimulationTrialEntity::class
    ],
    version = 3,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun lessonDao(): LessonDao
    abstract fun translationDao(): TranslationDao
    abstract fun historyDao(): HistoryDao
    abstract fun favoriteDao(): FavoriteDao
    abstract fun pendingRequestDao(): PendingRequestDao
    abstract fun usageEventDao(): UsageEventDao
    abstract fun studentProgressDao(): StudentProgressDao
    abstract fun reviewScheduleDao(): ReviewScheduleDao
    abstract fun gamificationDao(): GamificationDao
    abstract fun classroomDao(): ClassroomDao
    abstract fun specimenDao(): SpecimenDao
    abstract fun simulationTrialDao(): SimulationTrialDao
}
