package com.biomate.app.data.remote

// - - - - OpenAI Chat Completions models - - - -

data class ChatMessage(
    val role: String, // "system", "user", or "assistant"
    val content: String
)

data class OpenAIChatRequest(
    val model: String = "gpt-4o-mini",
    val messages: List<ChatMessage>,
    val temperature: Double = 0.8,
    val response_format: ResponseFormat? = null
)

// - - - - Structured Outputs (JSON Schema) support - - - -
// Confirmed against OpenAI's current API reference: to force the model to
// return JSON matching an exact shape, set response_format to
// {"type": "json_schema", "json_schema": {name, schema, strict: true}}.
// Note that even with this set, `message.content` in the response is still
// a JSON-formatted STRING (see OpenAIChatResponse below) - - it must be
// parsed a second time by the app, it is not auto-deserialized into nested
// Kotlin objects by Retrofit/Gson at the top level.

data class ResponseFormat(
    val type: String = "json_schema",
    val json_schema: JsonSchemaWrapper
)

data class JsonSchemaWrapper(
    val name: String,
    val schema: Map<String, Any>,
    val strict: Boolean = true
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

// - - - - Quiz domain models - - - -
// These are parsed (via Gson, manually) out of the JSON *string* returned
// in message.content when a quiz-generation request is made with the
// json_schema response_format below. Not Room entities themselves - -
// a generated quiz is persisted as a serialized JSON blob on LessonEntity
// (quizJson) since it's always read/written together with its parent
// lesson, never queried independently.

data class QuizQuestion(
    val type: String, // "mcq" | "true_false" | "matching" | "short_answer" | "case_study"
    val question: String,
    val options: List<String>? = null, // present for mcq, true_false, matching
    val correctAnswer: String,
    val explanation: String
)

data class Quiz(
    val questions: List<QuizQuestion>
)

/**
 * The JSON Schema describing [Quiz], passed as response_format so the
 * model's output is guaranteed parseable rather than "usually valid JSON."
 */
val quizJsonSchema: Map<String, Any> = mapOf(
    "type" to "object",
    "properties" to mapOf(
        "questions" to mapOf(
            "type" to "array",
            "items" to mapOf(
                "type" to "object",
                "properties" to mapOf(
                    "type" to mapOf(
                        "type" to "string",
                        "enum" to listOf("mcq", "true_false", "matching", "short_answer", "case_study")
                    ),
                    "question" to mapOf("type" to "string"),
                    "options" to mapOf(
                        "type" to listOf("array", "null"),
                        "items" to mapOf("type" to "string")
                    ),
                    "correctAnswer" to mapOf("type" to "string"),
                    "explanation" to mapOf("type" to "string")
                ),
                "required" to listOf("type", "question", "options", "correctAnswer", "explanation"),
                "additionalProperties" to false
            )
        )
    ),
    "required" to listOf("questions"),
    "additionalProperties" to false
)

// - - - - Vision (image recognition) models - - - -
// A separate message/request shape from ChatMessage/OpenAIChatRequest
// above, because vision calls need `content` to be an ARRAY of typed
// blocks (text + image_url), not a plain string. Confirmed against
// OpenAI's current API reference (developers.openai.com/api/docs/guides/
// images-vision): images can be provided as a fully-qualified URL or as
// a Base64-encoded data URL in an "image_url" content block.

data class ImageUrlWrapper(val url: String)

data class VisionContentBlock(
    val type: String, // "text" | "image_url"
    val text: String? = null,
    val image_url: ImageUrlWrapper? = null
)

data class VisionMessage(
    val role: String,
    val content: List<VisionContentBlock>
)

data class VisionChatRequest(
    val model: String = "gpt-4o-mini",
    val messages: List<VisionMessage>,
    val temperature: Double = 0.4,
    val response_format: ResponseFormat? = null
)

// - - - - Structured specimen identification - - - -
// Upgrades identifyOrganism from a free-text description to structured
// data (name, confidence, taxonomy, care/habitat), the same way quizzes
// use response_format:json_schema - - this is the one genuinely good idea
// worth adopting from the Gemini-based proposal (structured, cacheable
// identification data), reimplemented on the existing OpenAI structured-
// outputs pipeline rather than switching providers.

data class SpecimenIdentification(
    val commonName: String,
    val scientificName: String?, // null if the model isn't confident enough to name one
    val confidencePercent: Int,  // 0-100
    val kingdom: String,
    val phylum: String,
    val family: String?,
    val description: String,
    val habitatOrCare: String
)

val specimenJsonSchema: Map<String, Any> = mapOf(
    "type" to "object",
    "properties" to mapOf(
        "commonName" to mapOf("type" to "string"),
        "scientificName" to mapOf("type" to listOf("string", "null")),
        "confidencePercent" to mapOf("type" to "integer"),
        "kingdom" to mapOf("type" to "string"),
        "phylum" to mapOf("type" to "string"),
        "family" to mapOf("type" to listOf("string", "null")),
        "description" to mapOf("type" to "string"),
        "habitatOrCare" to mapOf("type" to "string")
    ),
    "required" to listOf("commonName", "scientificName", "confidencePercent", "kingdom", "phylum", "family", "description", "habitatOrCare"),
    "additionalProperties" to false
)

// - - - - Khaya AI (GhanaNLP) translation models - - - -
// NOTE: field names follow the public example on translation.ghananlp.org
// ("in" and "lang"). Confirm exact field/endpoint names against your
// Khaya AI developer-portal API reference once you have an account,
// since authenticated docs may differ slightly from the public preview.

data class KhayaLanguage(
    val code: String,
    val name: String
)

data class KhayaTranslateRequest(
    val `in`: String,
    val lang: String // e.g. "en-tw" (English -> Twi), "en-ee" (English -> Ewe)
)

// The translate endpoint returns the translated string; some Azure APIM
// deployments wrap it in a JSON field instead of returning raw text.
// KhayaService below handles the raw-string case — adjust if your
// account's response shape differs.

// - - - - OpenAI Image Generation models - ---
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
