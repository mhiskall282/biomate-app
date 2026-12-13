package com.biomate.app.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.biomate.app.data.curriculum.CurriculumTopic
import com.biomate.app.viewmodel.TopicTutorViewModel

/**
 * Reusable AI Panel for Topic-specific tutoring.
 * Automatically handles topic context and enquiry-based scaffolding.
 */
@Composable
fun TopicAiPanel(
    topic: CurriculumTopic,
    modifier: Modifier = Modifier,
    viewModel: TopicTutorViewModel = viewModel()
) {
    var question by remember { mutableStateOf("") }
    val state = viewModel.state

    Card(modifier = modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("Ask BioMate about ${topic.title}", style = MaterialTheme.typography.titleMedium)
            Text(
                "Ask questions, request examples, or seek clarification on this topic. BioMate provides curriculum-grounded guidance.",
                style = MaterialTheme.typography.bodySmall
            )

            state.answer?.let { answer ->
                Card(
                    colors = androidx.compose.material3.CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surfaceVariant
                    )
                ) {
                    Text(
                        text = answer,
                        modifier = Modifier.padding(12.dp),
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
            }

            if (state.loading) {
                LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            }

            TextField(
                value = question,
                onValueChange = { question = it },
                modifier = Modifier.fillMaxWidth(),
                placeholder = { Text("What would you like to know?") },
                singleLine = false,
                maxLines = 3
            )

            Button(
                onClick = {
                    viewModel.ask(topic, question)
                    question = ""
                },
                enabled = question.isNotBlank() && !state.loading,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Ask BioMate")
            }

            state.error?.let {
                Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.labelSmall)
            }
        }
    }
}
