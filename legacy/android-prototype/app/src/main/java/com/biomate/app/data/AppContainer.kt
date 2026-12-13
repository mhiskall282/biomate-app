package com.biomate.app.data

import android.content.Context
import androidx.room.Room
import com.biomate.app.data.local.AppDatabase
import com.biomate.app.data.repository.*

/**
 * A deliberately simple manual dependency container (a "service locator")
 * rather than a full DI framework like Hilt.
 *
 * Updated Build: Centralized AI architecture around BioMateAIService.
 */
object AppContainer {
    lateinit var database: AppDatabase
        private set
    lateinit var connectivityObserver: ConnectivityObserver
        private set
    lateinit var aiService: BioMateAIService
        private set
    lateinit var simulationRepository: SimulationRepository
        private set
    lateinit var translationRepository: TranslationRepository
        private set
    lateinit var workspaceRepository: WorkspaceRepository
        private set
    lateinit var analyticsRepository: AnalyticsRepository
        private set
    lateinit var learningRepository: LearningRepository
        private set
    lateinit var gamificationRepository: GamificationRepository
        private set
    lateinit var classroomRepository: ClassroomRepository
        private set
    lateinit var specimenRepository: SpecimenRepository
        private set
    lateinit var simulationTrialRepository: SimulationTrialRepository
        private set

    private var initialized = false

    fun init(context: Context) {
        if (initialized) return
        val appContext = context.applicationContext

        database = Room.databaseBuilder(appContext, AppDatabase::class.java, "biomate.db")
            .fallbackToDestructiveMigration()
            .build()
        connectivityObserver = ConnectivityObserver(appContext)

        analyticsRepository = AnalyticsRepository(database.usageEventDao())
        learningRepository = LearningRepository(
            studentProgressDao = database.studentProgressDao(),
            reviewScheduleDao = database.reviewScheduleDao()
        )
        gamificationRepository = GamificationRepository(database.gamificationDao())
        classroomRepository = ClassroomRepository(database.classroomDao())
        specimenRepository = SpecimenRepository(database.specimenDao())
        simulationTrialRepository = SimulationTrialRepository(database.simulationTrialDao(), appContext)

        translationRepository = TranslationRepository(
            translationDao = database.translationDao(),
            historyDao = database.historyDao(),
            pendingRequestDao = database.pendingRequestDao(),
            usageEventDao = database.usageEventDao(),
            connectivityObserver = connectivityObserver
        )

        // Unified AI Service - Initialized before repositories that depend on it
        aiService = BioMateAIService(
            historyDao = database.historyDao(),
            pendingRequestDao = database.pendingRequestDao(),
            usageEventDao = database.usageEventDao(),
            connectivityObserver = connectivityObserver,
            learningRepository = learningRepository,
            translationRepository = translationRepository
        )

        simulationRepository = SimulationRepository(
            historyDao = database.historyDao(),
            pendingRequestDao = database.pendingRequestDao(),
            usageEventDao = database.usageEventDao(),
            connectivityObserver = connectivityObserver,
            learningRepository = learningRepository,
            aiService = aiService
        )

        workspaceRepository = WorkspaceRepository(
            lessonDao = database.lessonDao(),
            favoriteDao = database.favoriteDao(),
            translationDao = database.translationDao(),
            usageEventDao = database.usageEventDao(),
            appContext = appContext
        )

        initialized = true
    }
}
