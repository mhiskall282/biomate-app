package com.biomate.app.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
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
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import com.biomate.app.data.AppContainer
import com.biomate.app.data.repository.TrialExplanationResult
import com.biomate.app.ui.components.SimSlider
import com.biomate.app.ui.components.TypingIndicator
import kotlinx.coroutines.launch
import kotlin.math.abs
import kotlin.math.min

/**
 * Interactive photosynthesis simulation: light, CO2, water, and
 * temperature sliders drive a live-updating rate, modeled on the same
 * "law of limiting factors" the textbook's own light-intensity data
 * table illustrates (rate saturates once the scarcest input stops being
 * scarce) and the temperature-denatures-enzymes relationship covered in
 * "Factors affecting photosynthesis." Rate is expressed in the same
 * units (ml O2/min, 0-12) as that table for continuity with what's
 * already taught.
 */
@Composable
fun PhotosynthesisSimScreen(modifier: Modifier = Modifier) {
    var light by remember { mutableFloatStateOf(50f) }
    var co2 by remember { mutableFloatStateOf(50f) }
    var temperature by remember { mutableFloatStateOf(25f) }
    var water by remember { mutableFloatStateOf(50f) }
    var hasInteracted by remember { mutableStateOf(false) }
    var savedTrialId by remember { mutableStateOf<Long?>(null) }
    var isSaving by remember { mutableStateOf(false) }
    var isExplaining by remember { mutableStateOf(false) }
    var explanation by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    val lightFactor = min(1f, light / 70f)
    val co2Factor = min(1f, co2 / 60f)
    val waterFactor = min(1f, water / 50f)
    val tempFactor = (1f - abs(temperature - 25f) / 25f).coerceAtLeast(0f)
    val limiting = minOf(lightFactor, co2Factor, waterFactor)
    val rate = limiting * tempFactor * 12f

    val limitingFactorName = when (minOf(lightFactor, co2Factor, waterFactor)) {
        lightFactor -> "Light intensity"
        co2Factor -> "CO\u2082 concentration"
        else -> "Water availability"
    }
    val tempStatus = when {
        temperature < 15f -> "Too cold \u2014 enzyme activity is slow"
        temperature > 35f -> "Too hot \u2014 enzymes are starting to denature"
        else -> "Good range for enzyme activity"
    }

    LaunchedEffect(hasInteracted) {
        if (hasInteracted) scope.launch { AppContainer.gamificationRepository.recordSimulationExplored() }
    }

    Column(
        modifier = modifier.fillMaxSize().padding(20.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text(text = "Photosynthesis Simulator", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "Move the sliders and watch the rate respond in real time \u2014 the same limiting-factors idea from the Factors Affecting Photosynthesis lesson.",
            style = MaterialTheme.typography.bodyMedium
        )

        SimSlider("Light intensity", light, 0f..100f) { light = it; hasInteracted = true; savedTrialId = null; explanation = null }
        SimSlider("CO\u2082 concentration", co2, 0f..100f) { co2 = it; hasInteracted = true; savedTrialId = null; explanation = null }
        SimSlider("Temperature (\u00b0C)", temperature, 0f..50f) { temperature = it; hasInteracted = true; savedTrialId = null; explanation = null }
        SimSlider("Water availability", water, 0f..100f) { water = it; hasInteracted = true; savedTrialId = null; explanation = null }

        HorizontalDivider()

        Text(text = "Rate of photosynthesis: ${"%.1f".format(rate)} ml O\u2082/min", style = MaterialTheme.typography.titleMedium)
        Canvas(modifier = Modifier.fillMaxWidth().height(140.dp)) {
            val barWidth = size.width * 0.28f
            val maxBarHeight = size.height - 20f
            val barHeight = (rate / 12f).coerceIn(0f, 1f) * maxBarHeight
            drawRect(
                color = Color(0xFF2E7D32),
                topLeft = Offset(size.width / 2 - barWidth / 2, size.height - barHeight - 10f),
                size = Size(barWidth, barHeight)
            )
            drawRect(
                color = Color(0xFFBDBDBD),
                topLeft = Offset(size.width / 2 - barWidth / 2, 10f),
                size = Size(barWidth, size.height - 20f),
                style = Stroke(width = 2f)
            )
        }

        Text(
            text = if (rate < 11.5f) "Limiting factor right now: $limitingFactorName" else "No single factor is limiting \u2014 rate is near maximum.",
            style = MaterialTheme.typography.bodyMedium
        )
        Text(text = "Temperature: $tempStatus", style = MaterialTheme.typography.bodyMedium)

        val limitingLabel = if (rate < 11.5f) limitingFactorName else "None (near maximum)"
        val paramsSummary = "Light ${light.toInt()}, CO2 ${co2.toInt()}, Temp ${temperature.toInt()}\u00b0C, Water ${water.toInt()}"
        val ratePercent = (rate / 12f * 100).toDouble()

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(
                onClick = {
                    isSaving = true
                    scope.launch {
                        val id = AppContainer.simulationTrialRepository.saveTrial(
                            simulationType = "Photosynthesis",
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
                        when (val result = AppContainer.simulationRepository.explainTrial("Photosynthesis", paramsSummary, ratePercent, limitingLabel)) {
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
    }
}
