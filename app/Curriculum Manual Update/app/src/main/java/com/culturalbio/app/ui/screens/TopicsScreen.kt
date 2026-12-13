package com.culturalbio.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.culturalbio.app.learning.CurriculumTopic
import com.culturalbio.app.learning.LearningViewModel

@Composable
fun TopicsScreen(
    modifier: Modifier = Modifier,
    onTopicSelected: (String) -> Unit,
    viewModel: LearningViewModel = viewModel()
) {
    val topics by viewModel.topics.collectAsState()
    val progress by viewModel.progress.collectAsState()
    var selectedStrand by remember { mutableStateOf<String?>(null) }
    var selectedSub by remember { mutableStateOf<String?>(null) }
    val strands = topics.map { it.strand }.distinct()
    val visible = topics.filter { (selectedStrand == null || it.strand == selectedStrand) && (selectedSub == null || it.subStrand == selectedSub) }

    LazyColumn(
        modifier = modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Text("Topics", style = MaterialTheme.typography.headlineMedium)
            Text("Curriculum → Strand → Sub-strand → Topic → Content → Assessment", style = MaterialTheme.typography.bodySmall)
            Spacer(Modifier.height(10.dp))
        }
        item {
            Text("Strands", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(6.dp))
            strands.forEach { strand ->
                FilterChip(
                    selected = selectedStrand == strand,
                    onClick = { selectedStrand = if (selectedStrand == strand) null else strand; selectedSub = null },
                    label = { Text(strand) },
                    modifier = Modifier.padding(end = 6.dp, bottom = 6.dp)
                )
            }
        }
        if (selectedStrand != null) {
            item {
                Text("Sub-strands", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(4.dp))
                topics.filter { it.strand == selectedStrand }.map { it.subStrand }.distinct().forEach { sub ->
                    FilterChip(
                        selected = selectedSub == sub,
                        onClick = { selectedSub = if (selectedSub == sub) null else sub },
                        label = { Text(sub) },
                        modifier = Modifier.padding(end = 6.dp, bottom = 6.dp)
                    )
                }
            }
        }
        items(visible, key = { it.id }) { topic ->
            TopicCard(topic, progress[topic.id]?.mastery ?: 0, progress[topic.id]?.completion ?: 0) {
                viewModel.selectTopic(topic.id)
                onTopicSelected(topic.id)
            }
        }
    }
}

@Composable
private fun TopicCard(topic: CurriculumTopic, mastery: Int, completion: Int, onClick: () -> Unit) {
    Card(Modifier.fillMaxWidth().clickable { onClick() }) {
        Column(Modifier.padding(16.dp)) {
            Text("Week ${topic.week}", style = MaterialTheme.typography.labelMedium)
            Text(topic.title, style = MaterialTheme.typography.titleMedium)
            Text(topic.subStrand, style = MaterialTheme.typography.bodySmall)
            Spacer(Modifier.height(8.dp))
            LinearProgressIndicator(progress = { completion / 100f }, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(4.dp))
            Text("Mastery $mastery% • Completion $completion%", style = MaterialTheme.typography.bodySmall)
        }
    }
}
