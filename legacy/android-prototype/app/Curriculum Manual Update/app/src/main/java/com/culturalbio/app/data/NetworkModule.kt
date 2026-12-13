package com.culturalbio.app.data

import com.culturalbio.app.BuildConfig
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.converter.scalars.ScalarsConverterFactory
import java.util.concurrent.TimeUnit

object NetworkModule {

    private val logging = HttpLoggingInterceptor().apply {
        level = if (BuildConfig.DEBUG) HttpLoggingInterceptor.Level.BODY
        else HttpLoggingInterceptor.Level.NONE
    }

    private val client = OkHttpClient.Builder()
        .addInterceptor(logging)
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .build()

    val openAIService: OpenAIApiService by lazy {
        Retrofit.Builder()
            .baseUrl("https://api.openai.com/")
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(OpenAIApiService::class.java)
    }

    // NOTE: confirm the exact base URL for your Khaya AI account in the
    // developer portal (translation.ghananlp.org) — Azure APIM deployments
    // are often per-subscription. Replace the placeholder below.
    val khayaService: KhayaApiService by lazy {
        Retrofit.Builder()
            .baseUrl("https://translation-api.ghananlp.org/")
            .client(client)
            .addConverterFactory(ScalarsConverterFactory.create())
            .build()
            .create(KhayaApiService::class.java)
    }

    val youtubeService: YouTubeApiService by lazy {
        Retrofit.Builder()
            .baseUrl("https://www.googleapis.com/")
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(YouTubeApiService::class.java)
    }

    fun openAIAuthHeader(): String = "Bearer ${BuildConfig.OPENAI_API_KEY}"
    fun khayaApiKey(): String = BuildConfig.KHAYA_API_KEY
    fun youtubeApiKey(): String = BuildConfig.YOUTUBE_API_KEY
}
