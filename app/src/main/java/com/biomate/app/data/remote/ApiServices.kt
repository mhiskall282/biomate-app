package com.biomate.app.data.remote

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.Headers
import retrofit2.http.POST
import retrofit2.http.Query

interface OpenAIApiService {
    @Headers("Content-Type: application/json")
    @POST("v1/chat/completions")
    suspend fun getChatCompletion(
        @Header("Authorization") authHeader: String,
        @Body request: OpenAIChatRequest
    ): OpenAIChatResponse

    @Headers("Content-Type: application/json")
    @POST("v1/images/generations")
    suspend fun generateImage(
        @Header("Authorization") authHeader: String,
        @Body request: ImageGenerationRequest
    ): ImageGenerationResponse

    // Same endpoint as getChatCompletion and same response shape - -
    // separate function only because the request body type differs
    // (VisionChatRequest's messages carry array-typed content for
    // image input; see the doc comment on VisionMessage in Models.kt).
    @Headers("Content-Type: application/json")
    @POST("v1/chat/completions")
    suspend fun getVisionCompletion(
        @Header("Authorization") authHeader: String,
        @Body request: VisionChatRequest
    ): OpenAIChatResponse
}

interface YouTubeApiService {
    @GET("youtube/v3/search")
    suspend fun searchVideos(
        @Query("key") apiKey: String,
        @Query("q") query: String,
        @Query("part") part: String = "snippet",
        @Query("type") type: String = "video",
        @Query("maxResults") maxResults: Int = 4,
        @Query("safeSearch") safeSearch: String = "strict",
        @Query("relevanceLanguage") relevanceLanguage: String = "en"
    ): YouTubeSearchResponse
}

interface KhayaApiService {
    @GET("v1/languages")
    suspend fun getLanguages(
        @Header("Ocp-Apim-Subscription-Key") apiKey: String
    ): List<KhayaLanguage>

    @Headers("Content-Type: application/json")
    @POST("translate")
    suspend fun translate(
        @Header("Ocp-Apim-Subscription-Key") apiKey: String,
        @Body request: KhayaTranslateRequest
    ): String
}


data class BackendTranslateRequest(val input: String, val language: String)
data class BackendActivityRequest(val learnerId: String, val learnerName: String, val activity: String, val topic: String, val progress: Int = 0)
data class BackendLearner(val learnerId: String, val learnerName: String, val activity: String, val topic: String, val progress: Int, val lastSeen: Long)
data class BackendLiveResponse(val code: String, val learners: List<BackendLearner>, val assignments: List<BackendAssignment>)
data class BackendAssignment(val id: String, val topic: String, val dueAt: Long, val title: String)
data class BackendAssignmentRequest(val title: String, val topic: String, val dueAt: Long)

interface BioMateBackendService {
    @POST("v1/khaya/translate")
    suspend fun translate(@Header("X-BioMate-App-Token") token: String, @Body request: BackendTranslateRequest): String

    @POST("classrooms/{code}/join")
    suspend fun join(@retrofit2.http.Path("code") code: String, @Header("X-BioMate-App-Token") token: String, @Body request: BackendActivityRequest): BackendLiveResponse

    @POST("classrooms/{code}/activity")
    suspend fun activity(@retrofit2.http.Path("code") code: String, @Header("X-BioMate-App-Token") token: String, @Body request: BackendActivityRequest): BackendLiveResponse

    @GET("classrooms/{code}/live")
    suspend fun live(@retrofit2.http.Path("code") code: String, @retrofit2.http.Header("X-BioMate-App-Token") token: String): BackendLiveResponse

    @POST("classrooms/{code}/assignments")
    suspend fun createAssignment(@retrofit2.http.Path("code") code: String, @Header("X-BioMate-App-Token") token: String, @Body request: BackendAssignmentRequest): BackendLiveResponse
}
