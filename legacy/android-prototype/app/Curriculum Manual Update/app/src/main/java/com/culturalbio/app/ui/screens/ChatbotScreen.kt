package com.culturalbio.app.ui.screens

import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import coil.compose.AsyncImage
import com.culturalbio.app.util.TextToSpeechHelper
import com.culturalbio.app.util.rememberVoiceInputLauncher
import com.culturalbio.app.viewmodel.AccessibilityViewModel
import com.culturalbio.app.viewmodel.ChatViewModel

@Composable
fun ChatbotScreen(
    modifier: Modifier = Modifier,
    accessibility: AccessibilityViewModel,
    viewModel: ChatViewModel = viewModel()
) {
    val state = viewModel.uiState
    val context = LocalContext.current
    val tts = remember { TextToSpeechHelper(context) }

    DisposableEffect(Unit) {
        onDispose { tts.shutdown() }
    }

    // Respect the "read aloud by default" accessibility setting: speak
    // automatically as soon as a new result lands.
    LaunchedEffect(state.result) {
        if (accessibility.readAloudByDefault) {
            state.result?.let { tts.speak(it) }
        }
    }

    val touchTargetHeight = if (accessibility.largerTouchTargets) 64.dp else 48.dp

    val topicVoiceInput = rememberVoiceInputLauncher { spoken ->
        viewModel.onTopicChanged(spoken)
    }
    val contextVoiceInput = rememberVoiceInputLauncher { spoken ->
        viewModel.onCulturalContextChanged(spoken)
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(20.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = "AI Simulation Generator",
            style = MaterialTheme.typography.headlineSmall
        )

        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            OutlinedTextField(
                value = state.topic,
                onValueChange = viewModel::onTopicChanged,
                label = { Text("Biology topic (e.g. Osmosis, Photosynthesis)") },
                modifier = Modifier.weight(1f)
            )
            if (accessibility.voiceInputEnabled) {
                IconButton(
                    onClick = topicVoiceInput,
                    modifier = Modifier
                        .height(touchTargetHeight)
                        .semantics { contentDescription = "Dictate biology topic by voice" }
                ) {
                    Icon(Icons.Filled.Mic, contentDescription = null)
                }
            }
        }

        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            OutlinedTextField(
                value = state.culturalContext,
                onValueChange = viewModel::onCulturalContextChanged,
                label = { Text("Preferred cultural angle (optional)") },
                modifier = Modifier.weight(1f)
            )
            if (accessibility.voiceInputEnabled) {
                IconButton(
                    onClick = contextVoiceInput,
                    modifier = Modifier
                        .height(touchTargetHeight)
                        .semantics { contentDescription = "Dictate cultural angle by voice" }
                ) {
                    Icon(Icons.Filled.Mic, contentDescription = null)
                }
            }
        }

        Button(
            onClick = { viewModel.generateSimulation(accessibility.simplifiedLanguageMode) },
            enabled = !state.isLoading,
            modifier = Modifier
                .fillMaxWidth()
                .height(touchTargetHeight)
        ) {
            Text(if (state.isLoading) "Generating..." else "Generate Simulation")
        }

        if (state.isLoading) {
            CircularProgressIndicator()
        }

        state.error?.let {
            Text(text = it, color = Color.Red)
        }

        state.result?.let { result ->
            Row(verticalAlignment = androidx.compose.ui.Alignment.Top) {
                Text(
                    text = result,
                    style = MaterialTheme.typography.bodyLarge,
                    modifier = Modifier
                        .weight(1f)
                        .padding(top = 8.dp)
                )
                IconButton(
                    onClick = { tts.speak(result) },
                    modifier = Modifier.semantics {
                        contentDescription = "Read the generated simulation aloud"
                    }
                ) {
                    Icon(Icons.Filled.VolumeUp, contentDescription = null)
                }
            }

            // --- Illustration (opt-in) ---
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                OutlinedButton(
                    onClick = viewModel::generateIllustration,
                    enabled = !state.imageLoading,
                    modifier = Modifier
                        .weight(1f)
                        .height(touchTargetHeight)
                ) {
                    Text(if (state.imageLoading) "Drawing..." else "🖼️ Generate illustration")
                }
                OutlinedButton(
                    onClick = viewModel::findRelatedVideos,
                    enabled = !state.videosLoading,
                    modifier = Modifier
                        .weight(1f)
                        .height(touchTargetHeight)
                ) {
                    Text(if (state.videosLoading) "Searching..." else "🎬 Related videos")
                }
            }

            if (state.imageLoading) {
                CircularProgressIndicator()
            }
            state.imageError?.let { Text(text = it, color = Color.Red) }
            state.imageBase64?.let { b64 ->
                val bytes = remember(b64) { Base64.decode(b64, Base64.DEFAULT) }
                val bitmap = remember(bytes) {
                    BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                }
                if (bitmap != null) {
                    Image(
                        bitmap = bitmap.asImageBitmap(),
                        contentDescription = "AI-generated illustration for: ${state.topic}",
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(220.dp)
                            .clip(RoundedCornerShape(12.dp))
                    )
                } else {
                    Text(text = "Couldn't display the generated image.", color = Color.Red)
                }
            }

            // --- Related videos (opt-in) ---
            if (state.videosLoading) {
                CircularProgressIndicator()
            }
            state.videosError?.let { Text(text = it, color = Color.Red) }
            state.videos.forEach { video ->
                val videoId = video.id.videoId
                Row(
                    verticalAlignment = androidx.compose.ui.Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(enabled = videoId != null) {
                            val uri = Uri.parse("https://www.youtube.com/watch?v=$videoId")
                            context.startActivity(Intent(Intent.ACTION_VIEW, uri))
                        }
                        .semantics {
                            contentDescription = "Open video: ${video.snippet.title}"
                        }
                ) {
                    AsyncImage(
                        model = video.snippet.thumbnails.medium?.url,
                        contentDescription = null,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .size(width = 96.dp, height = 64.dp)
                            .clip(RoundedCornerShape(8.dp))
                    )
                    Column(modifier = Modifier.padding(start = 10.dp)) {
                        Text(
                            text = video.snippet.title,
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Text(
                            text = video.snippet.channelTitle,
                            style = MaterialTheme.typography.bodySmall,
                            color = Color.Gray
                        )
                    }
                }
            }
        }
    }
}
