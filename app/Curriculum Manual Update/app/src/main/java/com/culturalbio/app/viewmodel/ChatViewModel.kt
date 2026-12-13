package com.culturalbio.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.culturalbio.app.data.ChatMessage
import com.culturalbio.app.data.ImageGenerationRequest
import com.culturalbio.app.data.NetworkModule
import com.culturalbio.app.data.OpenAIChatRequest
import com.culturalbio.app.data.YouTubeItem
import kotlinx.coroutines.launch

data class SimulationUiState(
    val topic: String = "",
    val culturalContext: String = "",
    val isLoading: Boolean = false,
    val result: String? = null,
    val error: String? = null,
    // Image generation (opt-in, separate call — see generateIllustration)
    val imageLoading: Boolean = false,
    val imageBase64: String? = null,
    val imageError: String? = null,
    // Related videos (opt-in, separate call — see findRelatedVideos)
    val videosLoading: Boolean = false,
    val videos: List<YouTubeItem> = emptyList(),
    val videosError: String? = null
)

class ChatViewModel : ViewModel() {

    var uiState by mutableStateOf(SimulationUiState())
        private set

    fun onTopicChanged(value: String) {
        uiState = uiState.copy(topic = value)
    }

    fun onCulturalContextChanged(value: String) {
        uiState = uiState.copy(culturalContext = value)
    }

    // This system prompt is the core of the "culturally responsive" behavior:
    // it steers the model to root abstract biology concepts in familiar,
    // local, enquiry-based scenarios rather than generic textbook examples.
    private fun buildSystemPrompt(): String = """
        You are a curriculum design assistant for Ghanaian Senior High School
        and college-level Biology teaching. Your job is to generate short,
        culturally responsive teaching simulations and enquiry-based
        scenarios that help students grasp biology concepts by grounding
        them in familiar Ghanaian/West African contexts (local farming,
        food, markets, ecosystems, health practices, festivals, proverbs).

        For every request:
        1. Open with a short, vivid scenario set in a Ghanaian context
           relevant to the topic.
        2. Pose 2-3 open-ended enquiry questions a teacher can put to
           students (no direct answers) to drive discussion.
        3. Explain the underlying biology concept clearly and accurately.
        4. Suggest one simple, low-cost classroom or field activity
           students could try to explore the concept further.
        Keep the whole response under 350 words and use plain, clear
        language suitable for reading aloud in class.
    """.trimIndent()

    fun generateSimulation(simplifiedLanguage: Boolean = false) {
        val topic = uiState.topic.trim()
        if (topic.isEmpty()) {
            uiState = uiState.copy(error = "Enter a biology topic first.")
            return
        }

        val contextNote = uiState.culturalContext.trim().ifEmpty {
            "Use your judgement to pick a fitting Ghanaian cultural context."
        }

        // Starting a new simulation invalidates any image/videos generated
        // for the previous topic, so clear them rather than leaving stale
        // media attached to new text.
        uiState = uiState.copy(
            isLoading = true, error = null, result = null,
            imageBase64 = null, imageError = null,
            videos = emptyList(), videosError = null
        )

        viewModelScope.launch {
            try {
                val systemPrompt = buildSystemPrompt() + if (simplifiedLanguage) {
                    "\n\nACCESSIBILITY MODE: The reader may have a cognitive " +
                        "or learning difference. Use short sentences (under " +
                        "15 words), common everyday words instead of technical " +
                        "jargon where possible, and define any biology term you " +
                        "must use the first time it appears. Use plenty of line " +
                        "breaks so no paragraph is more than 3 sentences."
                } else ""

                val request = OpenAIChatRequest(
                    messages = listOf(
                        ChatMessage(role = "system", content = systemPrompt),
                        ChatMessage(
                            role = "user",
                            content = "Biology topic: $topic\n" +
                                "Preferred cultural angle: $contextNote"
                        )
                    )
                )
                val response = NetworkModule.openAIService.getChatCompletion(
                    authHeader = NetworkModule.openAIAuthHeader(),
                    request = request
                )
                val text = response.choices.firstOrNull()?.message?.content
                    ?: "No response generated. Try rephrasing the topic."
                uiState = uiState.copy(isLoading = false, result = text)
            } catch (e: Exception) {
                uiState = uiState.copy(
                    isLoading = false,
                    error = "Couldn't generate a simulation: ${e.message}"
                )
            }
        }
    }

    /**
     * Generates a single illustrative image for the current simulation.
     * Kept as a separate, explicit action (not automatic) since image
     * generation adds real cost (~$0.01-$0.02/image at "low" quality) and
     * several extra seconds of latency — a teacher on a limited data plan
     * or school budget should choose this, not have it forced on every
     * generation.
     */
    fun generateIllustration() {
        val topic = uiState.topic.trim()
        val sceneHint = uiState.result?.take(300) ?: ""
        if (topic.isEmpty()) return

        uiState = uiState.copy(imageLoading = true, imageError = null, imageBase64 = null)

        viewModelScope.launch {
            try {
                val prompt = """
                    Educational illustration for a Ghanaian Senior High School
                    biology classroom. Topic: $topic.
                    Scene context: $sceneHint
                    Style: simple, clear, colorful digital illustration suitable
                    for teenagers. No text, labels, or captions in the image
                    itself. Culturally appropriate and respectful.
                """.trimIndent()

                val response = NetworkModule.openAIService.generateImage(
                    authHeader = NetworkModule.openAIAuthHeader(),
                    request = ImageGenerationRequest(prompt = prompt)
                )
                val b64 = response.data.firstOrNull()?.b64_json
                if (b64.isNullOrBlank()) {
                    uiState = uiState.copy(
                        imageLoading = false,
                        imageError = "No image returned. Try again."
                    )
                } else {
                    uiState = uiState.copy(imageLoading = false, imageBase64 = b64)
                }
            } catch (e: Exception) {
                uiState = uiState.copy(
                    imageLoading = false,
                    imageError = "Couldn't generate an image: ${e.message}"
                )
            }
        }
    }

    /**
     * Finds real, existing educational videos on the current topic via the
     * YouTube Data API, rather than attempting to generate video — see the
     * comment on ImageGenerationRequest/YouTubeSearchResponse in Models.kt
     * for why generated video isn't a good fit here.
     */
    fun findRelatedVideos() {
        val topic = uiState.topic.trim()
        if (topic.isEmpty()) return

        uiState = uiState.copy(videosLoading = true, videosError = null, videos = emptyList())

        viewModelScope.launch {
            try {
                val response = NetworkModule.youtubeService.searchVideos(
                    apiKey = NetworkModule.youtubeApiKey(),
                    query = "$topic biology explained"
                )
                uiState = uiState.copy(videosLoading = false, videos = response.items)
            } catch (e: Exception) {
                uiState = uiState.copy(
                    videosLoading = false,
                    videosError = "Couldn't load videos: ${e.message}"
                )
            }
        }
    }
}
