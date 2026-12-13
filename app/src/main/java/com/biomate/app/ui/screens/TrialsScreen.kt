package com.biomate.app.ui.screens

import android.content.Intent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.Science
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import androidx.lifecycle.viewmodel.compose.viewModel
import com.biomate.app.ui.components.EmptyState
import com.biomate.app.viewmodel.TrialsViewModel

@Composable
fun TrialsScreen(modifier: Modifier = Modifier, viewModel: TrialsViewModel = viewModel()) {
    val state = viewModel.uiState
    val context = LocalContext.current

    LaunchedEffect(state.exportEvent) {
        state.exportEvent?.let { event ->
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", event.file)
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "application/pdf"
                putExtra(Intent.EXTRA_STREAM, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            context.startActivity(Intent.createChooser(shareIntent, "Share lab report"))
        }
    }

    Column(
        modifier = modifier.fillMaxSize().padding(20.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text(text = "My Trials", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "Every saved run from the Photosynthesis and Enzyme Kinetics simulators.",
            style = MaterialTheme.typography.bodyMedium
        )

        if (state.trials.isEmpty()) {
            EmptyState(
                icon = Icons.Filled.Science,
                title = "No trials saved yet",
                subtitle = "Open a simulation, adjust the sliders, and tap \"Save trial.\""
            )
        } else {
            Button(
                onClick = viewModel::exportToPdf,
                enabled = !state.isExporting,
                modifier = Modifier.fillMaxWidth()
            ) {
                Icon(Icons.Filled.PictureAsPdf, contentDescription = null, modifier = Modifier.padding(end = 6.dp))
                Text(if (state.isExporting) "Exporting\u2026" else "Export lab report (PDF)")
            }
            state.trials.forEach { trial ->
                Card(modifier = Modifier.fillMaxWidth()) {
                    Row(modifier = Modifier.padding(14.dp)) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(text = "${trial.simulationType} \u2014 ${trial.trialName}", style = MaterialTheme.typography.titleSmall)
                            Text(text = trial.parametersSummary, style = MaterialTheme.typography.bodySmall)
                            Text(
                                text = "Rate: ${trial.calculatedRate.toInt()}%  \u00b7  Limiting: ${trial.limitingFactor}",
                                style = MaterialTheme.typography.labelSmall
                            )
                            trial.aiExplanation?.let {
                                Text(text = it, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 4.dp))
                            }
                        }
                        IconButton(onClick = { viewModel.deleteTrial(trial) }) {
                            Icon(Icons.Filled.Delete, contentDescription = "Delete trial")
                        }
                    }
                }
            }
        }
    }
}
