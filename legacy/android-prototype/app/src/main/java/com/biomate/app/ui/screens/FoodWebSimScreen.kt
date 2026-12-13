package com.biomate.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.biomate.app.ui.components.SimulationAiPanel

@Composable
fun FoodWebSimScreen(modifier: Modifier = Modifier) {
    var grass by remember { mutableFloatStateOf(80f) }
    var grasshopper by remember { mutableFloatStateOf(60f) }
    var frog by remember { mutableFloatStateOf(50f) }
    var snake by remember { mutableFloatStateOf(35f) }
    var hawk by remember { mutableFloatStateOf(25f) }
    val g2 = (grass / 80f * 0.75f + 0.25f).coerceIn(0f,1f)
    val f2 = (grasshopper / 60f * g2).coerceIn(0f,1f)
    val s2 = (frog / 50f * f2).coerceIn(0f,1f)
    val h2 = (snake / 35f * s2).coerceIn(0f,1f)
    Column(modifier = modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Food Web Ecology Lab", style = MaterialTheme.typography.headlineSmall)
        Text("Model population changes through linked feeding relationships. Try removing a producer and predict the cascade.", style = MaterialTheme.typography.bodyMedium)
        PopulationControl("Grass / producer", grass) { grass = it }
        PopulationControl("Grasshoppers", grasshopper) { grasshopper = it }
        PopulationControl("Frogs", frog) { frog = it }
        PopulationControl("Snakes", snake) { snake = it }
        PopulationControl("Hawks", hawk) { hawk = it }
        Card { Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Predicted stability", style = MaterialTheme.typography.titleMedium)
            Text("Grasshopper support: ${(f2 * 100).toInt()}%")
            LinearProgressIndicator(progress = f2, modifier = Modifier.fillMaxWidth())
            Text("Frog support: ${(s2 * 100).toInt()}%")
            LinearProgressIndicator(progress = s2, modifier = Modifier.fillMaxWidth())
            Text("Snake support: ${(h2 * 100).toInt()}%")
            LinearProgressIndicator(progress = h2, modifier = Modifier.fillMaxWidth())
            Text("Hawks depend indirectly on the producer through several trophic levels.", style = MaterialTheme.typography.bodySmall)
        }}
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { grass = 20f }) { Text("Low grass") }
            Button(onClick = { grass = 80f; grasshopper = 60f; frog = 50f; snake = 35f; hawk = 25f }) { Text("Reset") }
        }
        SimulationAiPanel(
            simulation = "Food Web",
            stateSummary = "Grass=${grass.toInt()}%; grasshoppers=${grasshopper.toInt()}%; frogs=${frog.toInt()}%; snakes=${snake.toInt()}%; hawks=${hawk.toInt()}%; predicted stability=${(h2*100).toInt()}%"
        )
    }
}

@Composable
private fun PopulationControl(label: String, value: Float, onChange: (Float) -> Unit) {
    Column { Text("$label: ${value.toInt()}%", style = MaterialTheme.typography.labelLarge); Slider(value = value, onValueChange = onChange, valueRange = 0f..100f) }
}
