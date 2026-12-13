package com.biomate.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.biomate.app.data.AppContainer
import com.biomate.app.data.repository.TrialExplanationResult
import com.biomate.app.ui.components.SimSlider
import com.biomate.app.ui.components.SimulationAiPanel
import com.biomate.app.ui.components.TypingIndicator
import kotlinx.coroutines.launch
import kotlin.math.abs
import kotlin.math.max

/**
 * Interactive enzyme kinetics simulation: temperature, pH, and substrate
 * concentration sliders drive a reaction-rate model combining
 * Michaelis-Menten-style substrate saturation with a simple denaturation
 * threshold - - directly reinforces "Enzymes... speed up chemical
 * reactions... denatured by extreme temperature/pH," already covered in
 * the DNA replication/protein synthesis material, applied interactively.
 */
@Composable
fun EnzymeSimScreen(modifier: Modifier = Modifier) {
    var temperature by remember { mutableFloatStateOf(37f) }
    var ph by remember { mutableFloatStateOf(7f) }
    var substrate by remember { mutableFloatStateOf(50f) }
    var hasInteracted by remember { mutableStateOf(false) }
    var savedTrialId by remember { mutableStateOf<Long?>(null) }
    var isSaving by remember { mutableStateOf(false) }
    var isExplaining by remember { mutableStateOf(false) }
    var explanation by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    val tempFactor = max(0f, 1f - abs(temperature - 37f) / 25f)
    val phFactor = max(0f, 1f - abs(ph - 7f) / 3f)
    val saturationFactor = substrate / (substrate + 20f)
    val reactionRate = (tempFactor * phFactor * saturationFactor * 100f).coerceIn(0f, 100f)
    val isDenatured = temperature > 55f || ph < 3f || ph > 11f

    val limitingFactorName = when (minOf(tempFactor, phFactor, saturationFactor)) {
        tempFactor -> "Temperature"
        phFactor -> "pH level"
        else -> "Substrate concentration"
    }

    LaunchedEffect(hasInteracted) {
        if (hasInteracted) scope.launch { AppContainer.gamificationRepository.recordSimulationExplored() }
    }

    fun onSliderChanged() { hasInteracted = true; savedTrialId = null; explanation = null }

    Column(
        modifier = modifier.fillMaxSize().padding(20.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text(text = "Enzyme Kinetics Simulator", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "Adjust temperature, pH, and substrate concentration to see how enzyme reaction rate - - and denaturation -- respond.",
            style = MaterialTheme.typography.bodyMedium
        )

        SimSlider("Temperature (\u00b0C)", temperature, 0f..70f) { temperature = it; onSliderChanged() }
        SimSlider("pH level", ph, 1f..14f) { ph = it; onSliderChanged() }
        SimSlider("Substrate concentration", substrate, 0f..100f) { substrate = it; onSliderChanged() }

        HorizontalDivider()

        Card(
            colors = CardDefaults.cardColors(containerColor = if (isDenatured) Color(0xFFFDECEA) else Color(0xFFE8F5E9)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(14.dp)) {
                Text(
                    text = if (isDenatured) "\u26A0\uFE0F Enzyme denatured" else "Reaction rate",
                    style = MaterialTheme.typography.titleSmall,
                    color = if (isDenatured) Color(0xFFC62828) else Color(0xFF1B5E20)
                )
                Text(
                    text = "${reactionRate.toInt()}% of maximum rate",
                    style = MaterialTheme.typography.headlineSmall,
                    color = if (isDenatured) Color(0xFFC62828) else Color(0xFF2E7D32)
                )
                LinearProgressIndicator(
                    progress = reactionRate / 100f,
                    modifier = Modifier.fillMaxWidth().height(8.dp).padding(top = 6.dp)
                )
            }
        }
        Text(
            text = if (isDenatured) "Extreme temperature or pH has broken the enzyme's shape - - it can no longer bind its substrate."
                else "Limiting factor right now: $limitingFactorName",
            style = MaterialTheme.typography.bodyMedium
        )

        val paramsSummary = "Temp ${temperature.toInt()}\u00b0C, pH ${"%.1f".format(ph)}, Substrate ${substrate.toInt()}"
        val limitingLabel = if (isDenatured) "Denaturation" else limitingFactorName
        val ratePercent = reactionRate.toDouble()

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(
                onClick = {
                    isSaving = true
                    scope.launch {
                        val id = AppContainer.simulationTrialRepository.saveTrial(
                            simulationType = "Enzyme Kinetics",
                            trialName = "Trial ${System.currentTimeMillis() % 10000}",
                            parametersSummary = paramsSummary,
                            calculatedRate = ratePercent,
                            limitingFactor = limitingLabel
                        )
                        savedTrialId = id
                        isSaving = false
                    }
                },
                enabled = !isSaving && savedTrialId == null,
                modifier = Modifier.weight(1f)
            ) { Text(if (savedTrialId != null) "Saved \u2713" else if (isSaving) "Saving..." else "Save trial") }

            OutlinedButton(
                onClick = {
                    isExplaining = true
                    scope.launch {
                        when (val result = AppContainer.simulationRepository.explainTrial("Enzyme Kinetics", paramsSummary, ratePercent, limitingLabel)) {
                            is TrialExplanationResult.Success -> {
                                explanation = result.explanation
                                savedTrialId?.let { AppContainer.simulationTrialRepository.attachExplanation(it, result.explanation) }
                            }
                            is TrialExplanationResult.Error -> explanation = result.message
                        }
                        isExplaining = false
                    }
                },
                enabled = !isExplaining,
                modifier = Modifier.weight(1f)
            ) { Text(if (isExplaining) "Thinking..." else "Explain with AI") }
        }
        if (isExplaining) TypingIndicator()
        explanation?.let { Text(text = it, style = MaterialTheme.typography.bodyMedium) }
        SimulationAiPanel(
            simulation = "Enzyme Kinetics",
            stateSummary = "Temperature=${temperature.toInt()}C; pH=${"%.1f".format(ph)}; substrate=${substrate.toInt()}; reaction rate=${reactionRate.toInt()}%; denatured=$isDenatured; limiting factor=$limitingFactorName"
        )
    }
}
