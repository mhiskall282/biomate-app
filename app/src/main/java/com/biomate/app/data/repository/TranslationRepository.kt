package com.biomate.app.data.repository

import com.biomate.app.data.ConnectivityObserver
import com.biomate.app.data.local.HistoryDao
import com.biomate.app.data.local.HistoryEntity
import com.biomate.app.data.local.PendingRequestDao
import com.biomate.app.data.local.PendingRequestEntity
import com.biomate.app.data.local.TranslationDao
import com.biomate.app.data.local.TranslationEntity
import com.biomate.app.data.local.UsageEventDao
import com.biomate.app.data.local.UsageEventEntity
import com.biomate.app.data.remote.KhayaTranslateRequest
import com.biomate.app.data.remote.NetworkModule
import com.google.gson.Gson

class TranslationRepository(
    private val translationDao: TranslationDao,
    private val historyDao: HistoryDao,
    private val pendingRequestDao: PendingRequestDao,
    private val usageEventDao: UsageEventDao,
    private val connectivityObserver: ConnectivityObserver
) {
    private val gson = Gson()

    suspend fun translate(params: TranslationParams): TranslationResult {
        usageEventDao.insert(
            UsageEventEntity(eventType = "language_used", label = params.targetLanguageLabel, createdAt = now())
        )

        if (!connectivityObserver.isOnlineNow()) {
            val cached = historyDao.findCachedTranslation(params.cacheKey())
            if (cached != null) {
                return TranslationResult.Success(cached.fullText, fromCache = true)
            }
            pendingRequestDao.insert(
                PendingRequestEntity(
                    requestType = "translation",
                    payloadJson = gson.toJson(params),
                    createdAt = now()
                )
            )
            return TranslationResult.Queued
        }

        return try {
            val text = callKhaya(params)
            val id = persistSuccess(params, text)
            TranslationResult.Success(text, fromCache = false, translationId = id)
        } catch (e: Exception) {
            usageEventDao.insert(
                UsageEventEntity(eventType = "error", label = "translation: ${e.message}", createdAt = now())
            )
            TranslationResult.Error("Translation failed: ${e.message}")
        }
    }

    suspend fun flushPendingRequests(): Int {
        val pending = pendingRequestDao.getAll().filter { it.requestType == "translation" }
        var flushed = 0
        for (request in pending) {
            val params = runCatching { gson.fromJson(request.payloadJson, TranslationParams::class.java) }.getOrNull()
            if (params == null) {
                pendingRequestDao.delete(request)
                continue
            }
            try {
                val text = callKhaya(params)
                persistSuccess(params, text)
                pendingRequestDao.delete(request)
                flushed++
            } catch (e: Exception) {
                // still offline or a transient failure - - retry next time
            }
        }
        return flushed
    }

    private suspend fun persistSuccess(params: TranslationParams, translatedText: String): Long {
        val id = translationDao.insert(
            TranslationEntity(
                sourceText = params.sourceText,
                targetLanguageCode = params.targetLanguageCode,
                targetLanguageLabel = params.targetLanguageLabel,
                translatedText = translatedText,
                createdAt = now()
            )
        )
        historyDao.insert(
            HistoryEntity(
                type = "translation",
                snippet = params.sourceText.take(60),
                fullText = translatedText,
                paramsKey = params.cacheKey(),
                createdAt = now()
            )
        )
        return id
    }

    private suspend fun callKhaya(params: TranslationParams): String {
        return if (com.biomate.app.BuildConfig.USE_BACKEND_PROXY) {
            NetworkModule.backendService.translate(
                token = "${com.biomate.app.BuildConfig.BACKEND_APP_TOKEN}",
                request = com.biomate.app.data.remote.BackendTranslateRequest(params.sourceText, "en-${params.targetLanguageCode}")
            )
        } else {
            NetworkModule.khayaService.translate(
                apiKey = NetworkModule.khayaApiKey(),
                request = KhayaTranslateRequest(`in` = params.sourceText, lang = "en-${params.targetLanguageCode}")
            )
        }
    }

    private fun now(): Long = System.currentTimeMillis()
}
