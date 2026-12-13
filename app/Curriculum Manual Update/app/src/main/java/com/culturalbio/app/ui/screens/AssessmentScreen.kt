package com.culturalbio.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.culturalbio.app.learning.LearningViewModel

@Composable
fun AssessmentScreen(onBack: () -> Unit, viewModel: LearningViewModel = viewModel()) {
    val questions by viewModel.questions.collectAsState()
    val index by viewModel.questionIndex.collectAsState()
    val selected by viewModel.selectedAnswer.collectAsState()
    val feedback by viewModel.feedback.collectAsState()
    val current = questions.getOrNull(index)
    var shortAnswer by remember(index) { mutableStateOf("") }

    Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        TextButton(onClick = onBack) { Text("← Topic") }
        if (current == null) {
            CircularProgressIndicator()
            Text("Preparing a curriculum-grounded assessment…")
            return@Column
        }
        Text("Assessment ${index + 1}/${questions.size}", style = MaterialTheme.typography.labelLarge)
        Text(current.question, style = MaterialTheme.typography.headlineSmall)
        Text("Concept: ${current.concept} • Difficulty ${current.difficulty}/5 • ${current.type}", style = MaterialTheme.typography.bodySmall)
        if (current.type == "SHORT") {
            OutlinedTextField(shortAnswer, { shortAnswer = it }, Modifier.fillMaxWidth(), label = { Text("Your answer") })
            Button(onClick = { viewModel.submitShortAnswer(shortAnswer) }, enabled = selected == null) { Text("Submit") }
        } else {
            current.options.forEach { option ->
                OutlinedButton(onClick = { viewModel.chooseAnswer(option) }, enabled = selected == null, modifier = Modifier.fillMaxWidth()) { Text(option) }
            }
        }
        feedback?.let { Card { Text(it, Modifier.padding(14.dp)) } }
        if (selected != null && index < questions.lastIndex) Button(onClick = viewModel::nextQuestion, modifier = Modifier.fillMaxWidth()) { Text("Next question") }
        if (selected != null && index == questions.lastIndex) Button(onClick = onBack, modifier = Modifier.fillMaxWidth()) { Text("Finish and return to topic") }
    }
}
