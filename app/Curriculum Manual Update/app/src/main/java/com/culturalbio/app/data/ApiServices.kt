package com.culturalbio.app.data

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
    @Headers("Content-Type: application/json")
    @POST("translate")
    suspend fun translate(
        @Header("Ocp-Apim-Subscription-Key") apiKey: String,
        @Body request: KhayaTranslateRequest
    ): String
}
