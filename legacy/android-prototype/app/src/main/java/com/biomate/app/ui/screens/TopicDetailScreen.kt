package com.biomate.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.platform.LocalContext
import android.content.Intent
import android.net.Uri
import com.biomate.app.data.AppContainer
import com.biomate.app.data.repository.VideosResult
import com.biomate.app.data.curriculum.CurriculumCatalog
import com.biomate.app.ui.components.TopicAiPanel
import kotlinx.coroutines.launch

@Composable
fun TopicDetailScreen(topicId: String, onOpenSimulation: (String) -> Unit, modifier: Modifier = Modifier) {
    val topic = CurriculumCatalog.find(topicId) ?: return
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var videosLoading by remember { mutableStateOf(false) }
    var videos by remember { mutableStateOf(emptyList<com.biomate.app.data.remote.YouTubeItem>()) }
    var videosError by remember { mutableStateOf<String?>(null) }

    Column(
        modifier = modifier.verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(topic.title, style = MaterialTheme.typography.headlineSmall)
        Text("Week ${topic.week} • ${topic.section}", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
        Text(topic.summary, style = MaterialTheme.typography.bodyLarge)

        Card {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Learning indicator", style = MaterialTheme.typography.titleMedium)
                Text(topic.learningIndicator)
            }
        }

        Card {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Core curriculum content", style = MaterialTheme.typography.titleMedium)
                Text(CurriculumCatalog.referenceContext(topic), style = MaterialTheme.typography.bodyMedium)
            }
        }

        Text("Topic contents", style = MaterialTheme.typography.titleLarge)
        topic.subtopics.forEachIndexed { index, item ->
            Card {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text("${index + 1}. $item", style = MaterialTheme.typography.titleSmall)
                    Text("Explore this concept using the textbook content, examples and enquiry activities.", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 4.dp))
                }
            }
        }

        Text("Primary reference", style = MaterialTheme.typography.titleMedium)
        Text("${topic.source}. Topic mapped from Week ${topic.week}.", style = MaterialTheme.typography.bodySmall)

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            if (topic.id in setOf("cell-transport", "dna", "dna-replication", "photosynthesis")) {
                OutlinedButton(onClick = { onOpenSimulation(topic.id) }) { Text("Open Lab") }
            }
        }

        Button(onClick = {
            videosLoading = true
            videosError = null
            scope.launch {
                when (val result = AppContainer.simulationRepository.findRelatedVideos(topic.title)) {
                    is VideosResult.Success -> videos = result.videos
                    is VideosResult.Error -> videosError = result.message
                }
                videosLoading = false
            }
        }, enabled = !videosLoading, modifier = Modifier.fillMaxWidth()) {
            Text(if (videosLoading) "Finding videos…" else "Find supplementary videos")
        }

        videos.forEach { video ->
            Card(modifier = Modifier.fillMaxWidth().clickable {
                val id = video.id.videoId
                if (id != null) context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/watch?v=$id")))
            }) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text(video.snippet.title, style = MaterialTheme.typography.titleSmall)
                    Text(video.snippet.channelTitle, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
        videosError?.let { Text(it, color = MaterialTheme.colorScheme.error) }

        // Unified AI Panel for Topic-specific tutoring
        TopicAiPanel(topic = topic)
    }
}
