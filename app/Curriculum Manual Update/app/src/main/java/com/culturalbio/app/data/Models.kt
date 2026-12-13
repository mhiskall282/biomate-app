package com.culturalbio.app.data

// ---- OpenAI Chat Completions models ----

data class ChatMessage(
    val role: String, // "system", "user", or "assistant"
    val content: String
)

data class OpenAIChatRequest(
    val model: String = "gpt-4o-mini",
    val messages: List<ChatMessage>,
    val temperature: Double = 0.8
)

data class OpenAIChoice(
    val index: Int,
    val message: ChatMessage,
    val finish_reason: String?
)

data class OpenAIChatResponse(
    val id: String?,
    val choices: List<OpenAIChoice>
)

// ---- Khaya AI (GhanaNLP) translation models ----
// NOTE: field names follow the public example on translation.ghananlp.org
// ("in" and "lang"). Confirm exact field/endpoint names against your
// Khaya AI developer-portal API reference once you have an account,
// since authenticated docs may differ slightly from the public preview.

data class KhayaTranslateRequest(
    val `in`: String,
    val lang: String // e.g. "en-tw" (English -> Twi), "en-ee" (English -> Ewe)
)

// The translate endpoint returns the translated string; some Azure APIM
// deployments wrap it in a JSON field instead of returning raw text.
// KhayaService below handles the raw-string case — adjust if your
// account's response shape differs.

// ---- OpenAI Image Generation models ----
// Confirmed against OpenAI's current API reference: GPT image models
// (gpt-image-1 and later) do NOT support a "response_format" parameter
// and always return base64-encoded images in "b64_json" — there is no
// "url" option for these models (unlike the older dall-e-2/dall-e-3).

data class ImageGenerationRequest(
    val model: String = "gpt-image-1",
    val prompt: String,
    val n: Int = 1,
    val size: String = "1024x1024", // gpt-image-1: 1024x1024 | 1536x1024 | 1024x1536 | auto
    val quality: String = "low" // low | medium | high — "low" keeps cost/latency down by default
)

data class ImageDatum(
    val b64_json: String?
)

data class ImageGenerationResponse(
    val data: List<ImageDatum>
)

// ---- YouTube Data API v3 (search) models ----
// Used for "Related videos" — real, existing educational videos rather
// than attempting to generate video content, which is not a good fit
// for this app (cost, latency, and content-safety review all scale up
// sharply for generated video, especially for a classroom-facing tool).

data class YouTubeSearchResponse(
    val items: List<YouTubeItem>
)

data class YouTubeItem(
    val id: YouTubeVideoId,
    val snippet: YouTubeSnippet
)

data class YouTubeVideoId(
    val videoId: String?
)

data class YouTubeSnippet(
    val title: String,
    val channelTitle: String,
    val thumbnails: YouTubeThumbnails
)

data class YouTubeThumbnails(
    val medium: YouTubeThumbnail?
)

data class YouTubeThumbnail(
    val url: String
)
