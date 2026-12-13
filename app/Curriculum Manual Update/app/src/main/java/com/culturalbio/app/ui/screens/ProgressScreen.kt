package com.culturalbio.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.culturalbio.app.learning.LearnerDashboard
import com.culturalbio.app.learning.LearningViewModel

@Composable
fun ProgressScreen(modifier: Modifier = Modifier, viewModel: LearningViewModel = viewModel()) {
    var dashboard by remember { mutableStateOf<LearnerDashboard?>(null) }
    LaunchedEffect(Unit) { dashboard = viewModel.dashboard() }
    val d = dashboard
    Column(modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("My Biology Progress", style = MaterialTheme.typography.headlineMedium)
        if (d == null) { CircularProgressIndicator(); return@Column }
        Card { Column(Modifier.padding(16.dp)) {
            Text("Overall mastery ${d.overallMastery}%", style = MaterialTheme.typography.titleLarge)
            LinearProgressIndicator(progress = { d.overallMastery / 100f }, Modifier.fillMaxWidth())
            Spacer(Modifier.height(8.dp)); Text("Level ${d.level} • ${d.xp} XP • ${d.completedTopics}/${d.totalTopics} topics completed")
        } }
        Card { Column(Modifier.padding(16.dp)) {
            Text("Strengths", style = MaterialTheme.typography.titleMedium)
            if (d.strongAreas.isEmpty()) Text("Keep practising to establish concept-level evidence.") else d.strongAreas.forEach { Text("• ${it.concept}: ${it.mastery}%") }
            Spacer(Modifier.height(8.dp)); Text("Needs practice", style = MaterialTheme.typography.titleMedium)
            if (d.weakAreas.isEmpty()) Text("No weak concepts identified yet.") else d.weakAreas.forEach { Text("• ${it.concept}: ${it.mastery}%") }
        } }
        d.recommendation?.let { r -> Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) { Column(Modifier.padding(16.dp)) { Text("Recommended next", style = MaterialTheme.typography.titleMedium); Text(r.title, style = MaterialTheme.typography.titleLarge); Text(r.reason) } } }
        Card { Column(Modifier.padding(16.dp)) { Text("Achievements", style = MaterialTheme.typography.titleMedium); Text("First Topic Completed • Topic Master • Perfect Score • Improvement Champion • Assessment Streak • Simulation Master • Learning Streak", style = MaterialTheme.typography.bodyMedium); Text("Achievement events are driven by stored learning activity rather than clicks.", style = MaterialTheme.typography.bodySmall) } }
    }
}
