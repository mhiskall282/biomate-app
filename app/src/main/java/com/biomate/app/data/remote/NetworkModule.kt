package com.biomate.app.data.remote

import com.biomate.app.BuildConfig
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

    /**
     * The single switch between "call OpenAI directly with a key baked
     * into this build" (fast to test, key extractable from the APK) and
     * "call your own deployed backend, which holds the real key" (see
     * backend-example/server.js and SETUP.md). Both `local.properties`
     * keys default to values that keep direct-mode working exactly as
     * before if you never touch them - - this is opt-in, not a breaking
     * change to the existing setup.
     */
    private val useBackendProxy: Boolean get() = BuildConfig.USE_BACKEND_PROXY
    private val backendBaseUrl: String get() = BuildConfig.BACKEND_BASE_URL

    val openAIService: OpenAIApiService by lazy {
        Retrofit.Builder()
            .baseUrl(if (useBackendProxy) backendBaseUrl else "https://api.openai.com/")
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(OpenAIApiService::class.java)
    }

    // NOTE: confirm the exact base URL for your Khaya AI account in the
    // developer portal (translation.ghananlp.org) — Azure APIM deployments
    // are often per-subscription. Replace the placeholder below. Not
    // currently covered by the backend-proxy toggle above (only OpenAI
    // calls are proxied in backend-example/server.js) - - see the doc
    // comment there for extending the same pattern to this service.
    val khayaService: KhayaApiService by lazy {
        Retrofit.Builder()
            .baseUrl(BuildConfig.KHAYA_BASE_URL)
            .client(client)
            .addConverterFactory(ScalarsConverterFactory.create())
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(KhayaApiService::class.java)
    }

    val backendService: BioMateBackendService by lazy {
        Retrofit.Builder()
            .baseUrl(if (useBackendProxy) backendBaseUrl else "http://10.0.2.2:3000/")
            .client(client)
            .addConverterFactory(ScalarsConverterFactory.create())
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(BioMateBackendService::class.java)
    }

    val youtubeService: YouTubeApiService by lazy {
        Retrofit.Builder()
            .baseUrl("https://www.googleapis.com/")
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(YouTubeApiService::class.java)
    }

    // In proxy mode, the app no longer holds a real OpenAI key at all
    // (BuildConfig.OPENAI_API_KEY can be left blank) - - the backend
    // attaches its own. The header must still be a non-empty string for
    // Retrofit's @Header annotation; its value is simply ignored server-side.
    fun openAIAuthHeader(): String =
        if (useBackendProxy) "Bearer via-backend-proxy" else "Bearer ${BuildConfig.OPENAI_API_KEY}"

    fun khayaApiKey(): String = BuildConfig.KHAYA_API_KEY
    fun youtubeApiKey(): String = BuildConfig.YOUTUBE_API_KEY
}
