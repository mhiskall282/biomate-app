package com.biomate.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

private data class SimEntry(val title: String, val description: String, val route: String?, val icon: String)

private val registry = listOf(
    SimEntry("Photosynthesis", "Experiment with light, CO₂, temperature and water.", "photosynthesis", "☀️"),
    SimEntry("Mitosis", "Explore cell division stages and chromosome behaviour.", "mitosis", "🧬"),
    SimEntry("Meiosis", "Step through meiosis and investigate genetic variation.", "meiosis", "🧬"),
    SimEntry("Genetics & Inheritance", "Run Mendelian crosses and compare probability with sampled offspring.", "genetics", "🧬"),
    SimEntry("Enzyme Kinetics", "Explore substrate concentration, pH, temperature and rate.", "enzyme", "⚗️"),
    SimEntry("Membrane Transport", "Use real concentration gradients to investigate diffusion, osmosis and active transport.", "transport", "🧫"),
    SimEntry("Food Web", "Change populations and observe cascading effects through trophic levels.", "foodweb", "🌿"),
    SimEntry("Human Heart", "Trace blood through chambers and vessels.", null, "❤️"),
    SimEntry("DNA Replication", "Explore replication enzymes and strand synthesis.", "genetics", "🧬")
)

/**
 * A registry-driven gallery: four simulations are fully interactive today
 * (Photosynthesis, Mitosis, Genetics, Enzyme Kinetics); the other three
 * are visible, explained, and clearly marked "coming soon" rather than
 * silently absent, so the architecture's extensibility is honest and
 * visible rather than implied.
 */
@Composable
fun SimulationsScreen(modifier: Modifier = Modifier, onOpenSimulation: (String) -> Unit, onOpenTrials: () -> Unit) {
    Column(
        modifier = modifier.fillMaxSize().padding(20.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text(text = "Interactive Simulations", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "Watching biology is better than reading it. Interacting with it is better still.",
            style = MaterialTheme.typography.bodyMedium
        )
        registry.forEach { entry ->
            Card(
                modifier = Modifier.fillMaxWidth()
                    .clickable(enabled = entry.route != null) { entry.route?.let(onOpenSimulation) }
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(text = "${entry.icon}  ${entry.title}", style = MaterialTheme.typography.titleMedium)
                    Text(text = entry.description, style = MaterialTheme.typography.bodyMedium)
                    if (entry.route == null) {
                        AssistChip(onClick = {}, label = { Text("Coming soon") }, enabled = false)
                    }
                }
            }
        }
        HorizontalDivider()
        Button(onClick = onOpenTrials, modifier = Modifier.fillMaxWidth()) { Text("\uD83D\uDCCB My Trials") }
    }
}
