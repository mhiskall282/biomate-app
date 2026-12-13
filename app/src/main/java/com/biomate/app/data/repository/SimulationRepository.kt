package com.biomate.app.data.repository

import com.biomate.app.data.ConnectivityObserver
import com.biomate.app.data.local.HistoryDao
import com.biomate.app.data.local.PendingRequestDao
import com.biomate.app.data.local.PendingRequestEntity
import com.biomate.app.data.local.UsageEventDao
import com.biomate.app.data.remote.YouTubeItem
import com.biomate.app.data.remote.NetworkModule
import com.google.gson.Gson

/**
 * Repository for simulation metadata and supplementary media.
 * Core generation logic has been moved to the unified [BioMateAIService].
 * This repository now focuses on video lookups and trial history orchestration.
 */
class SimulationRepository(
    private val historyDao: HistoryDao,
    private val pendingRequestDao: PendingRequestDao,
    private val usageEventDao: UsageEventDao,
    private val connectivityObserver: ConnectivityObserver,
    private val learningRepository: LearningRepository,
    private val aiService: BioMateAIService
) {
    private val gson = Gson()

    /**
     * Replays simulation requests that were queued while offline.
     */
    suspend fun flushPendingRequests(): Int {
        val pending = pendingRequestDao.getAll().filter { it.requestType == "simulation" }
        var flushed = 0
        for (request in pending) {
            val params = runCatching { gson.fromJson(request.payloadJson, SimulationParams::class.java) }.getOrNull()
            if (params == null) {
                pendingRequestDao.delete(request)
                continue
            }
            try {
                // generateSimulation delegates to aiService.generateContent which handles
                // the actual network call and history persistence.
                val result = generateSimulation(params)
                if (result is SimulationResult.Success) {
                    pendingRequestDao.delete(request)
                    flushed++
                }
            } catch (e: Exception) {
                // Ignore failure, will retry on next connectivity change
            }
        }
        return flushed
    }

    /**
     * Delegates content generation to the unified AI service.
     */
    suspend fun generateSimulation(params: SimulationParams): SimulationResult {
        return aiService.generateContent(params)
    }

    /**
     * Delegates quiz generation to the unified AI service.
     */
    suspend fun generateQuiz(topic: String, lessonText: String, difficulty: String): QuizResult {
        return aiService.generateQuiz(topic, lessonText, difficulty)
    }

    /**
     * Delegates identification to the unified AI service.
     */
    suspend fun identifyOrganism(imageBase64: String): IdentifyResult {
        return aiService.identifySpecimen(imageBase64)
    }

    /**
     * Delegates illustration generation to the unified AI service.
     */
    suspend fun generateIllustration(topic: String, sceneHint: String): ImageResult {
        return aiService.generateIllustration(topic, sceneHint)
    }

    /**
     * Fetches related videos from YouTube.
     */
    suspend fun findRelatedVideos(topic: String): VideosResult {
        if (!connectivityObserver.isOnlineNow()) {
            return VideosResult.Error("Finding videos needs an internet connection.")
        }
        return try {
            val response = NetworkModule.youtubeService.searchVideos(
                apiKey = NetworkModule.youtubeApiKey(),
                query = "$topic biology explained"
            )
            VideosResult.Success(response.items)
        } catch (e: Exception) {
            VideosResult.Error("Couldn't load videos: ${e.message}")
        }
    }

    /**
     * Delegates trial explanation to the unified AI service.
     */
    suspend fun explainTrial(simulationType: String, parametersSummary: String, ratePercent: Double, limitingFactor: String): TrialExplanationResult {
        return aiService.explainTrial(simulationType, parametersSummary, ratePercent, limitingFactor)
    }

    // askTopicTutor is now handled directly by BioMateAIService via the Unified ViewModel
}
