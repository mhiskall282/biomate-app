package com.biomate.app.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import com.biomate.app.viewmodel.SimulationAiViewModel

/**
 * Unified AI Panel for all BioMate simulations.
 * Provides context-aware tutoring, hints, and explanations based on the simulation state.
 */
@Composable
fun SimulationAiPanel(
    simulation: String,
    stateSummary: String,
    modifier: Modifier = Modifier,
    viewModel: SimulationAiViewModel = viewModel()
) {
    var question by remember { mutableStateOf("") }
    val state = viewModel.state

    Card(modifier = modifier.fillMaxWidth()) {
        Column(
            Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text("Ask BioMate Lab Assistant", style = MaterialTheme.typography.titleMedium)
            Text(
                "Request a hint, seek an explanation for your result, or ask why a specific biological process is occurring.",
                style = MaterialTheme.typography.bodySmall
            )

            state.answer?.let { answer ->
                Card(
                    colors = androidx.compose.material3.CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surfaceVariant
                    )
                ) {
                    Column(Modifier.padding(12.dp)) {
                        Text(text = answer, style = MaterialTheme.typography.bodyMedium)
                        state.translatedAnswer?.let { translated ->
                            androidx.compose.material3.HorizontalDivider(Modifier.padding(vertical = 8.dp))
                            Text(text = translated, style = MaterialTheme.typography.bodyMedium, fontStyle = androidx.compose.ui.text.font.FontStyle.Italic)
                        }
                    }
                }
            }

            if (state.loading) LinearProgressIndicator(Modifier.fillMaxWidth())

            TextField(
                value = question,
                onValueChange = { question = it },
                modifier = Modifier.fillMaxWidth(),
                placeholder = { Text("What would you like to know?") }
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                Button(
                    onClick = {
                        viewModel.ask(simulation, stateSummary, question)
                        question = ""
                    },
                    enabled = question.isNotBlank() && !state.loading,
                    modifier = Modifier.weight(1f)
                ) {
                    Text("Ask")
                }

                OutlinedButton(
                    onClick = {
                        viewModel.ask(simulation, stateSummary, "Give me a hint.", role = "assistant")
                    },
                    enabled = !state.loading,
                    modifier = Modifier.weight(1f)
                ) {
                    Text("Hint")
                }
            }

            state.error?.let {
                Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.labelSmall)
            }
        }
    }
}
