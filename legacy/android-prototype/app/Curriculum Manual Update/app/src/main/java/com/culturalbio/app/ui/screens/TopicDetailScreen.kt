package com.culturalbio.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.culturalbio.app.learning.LearningViewModel

@Composable
fun TopicDetailScreen(
    topicId: String,
    onBack: () -> Unit,
    viewModel: LearningViewModel = viewModel()
) {
    val topic by viewModel.selectedTopic.collectAsState()
    val loading by viewModel.loadingAssessment.collectAsState()
    val error by viewModel.assessmentError.collectAsState()
    if (topic == null || topic?.id != topicId) viewModel.selectTopic(topicId)
    val current = topic ?: return
    var assessmentVisible by remember { mutableStateOf(false) }

    if (assessmentVisible) {
        AssessmentScreen(onBack = { assessmentVisible = false }, viewModel = viewModel)
        return
    }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        TextButton(onClick = onBack) { Text("← Topics") }
        Text(current.title, style = MaterialTheme.typography.headlineSmall)
        Text("${current.strand} • ${current.subStrand}", style = MaterialTheme.typography.bodySmall)
        SourceCard(current.source)
        SectionCard("Learning objectives", "Identify the biological ideas, processes, characteristics and applications explicitly covered by this focal area.")
        viewModel.topicSections(current).forEach { section -> SectionCard(section.title, section.body) }
        SectionCard("Key points / summary", "Before assessment, explain the main process in your own words and identify one application or example supported by the source material.")
        SectionCard("Practice activity", "Use the explanation above to draw a labelled diagram, describe a process step-by-step, or relate the concept to a Ghanaian classroom, farm, ecosystem or everyday setting where appropriate.")
        Card {
            Column(Modifier.padding(16.dp)) {
                Text("Assessment", style = MaterialTheme.typography.titleMedium)
                Text("BioMate will generate questions from this topic's imported source content and diagnose performance by concept and difficulty.", style = MaterialTheme.typography.bodyMedium)
                Spacer(Modifier.height(8.dp))
                Button(onClick = { assessmentVisible = true; viewModel.startAssessment() }, enabled = !loading, modifier = Modifier.fillMaxWidth()) {
                    Text(if (loading) "Generating assessment…" else "Generate Topic Assessment")
                }
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            }
        }
    }
}

@Composable private fun SourceCard(source: String) {
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer)) {
        Text("Primary reference: $source", Modifier.padding(14.dp), style = MaterialTheme.typography.bodySmall)
    }
}

@Composable private fun SectionCard(title: String, body: String) {
    Card {
        Column(Modifier.padding(16.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(6.dp))
            Text(body, style = MaterialTheme.typography.bodyMedium)
        }
    }
}
