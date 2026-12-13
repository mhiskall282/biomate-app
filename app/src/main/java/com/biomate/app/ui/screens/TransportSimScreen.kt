package com.biomate.app.ui.screens

import android.annotation.SuppressLint
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.biomate.app.ui.components.SimulationAiPanel
import com.google.gson.Gson

/**
 * Enhanced state structure for the scientifically accurate Transport Simulation.
 * Captures variables affecting diffusion/osmosis and learner inquiry data.
 */
data class TransportSimState(
    val mode: String = "Diffusion",
    val outsideConcentration: String = "0",
    val insideConcentration: String = "0",
    val gradient: String = "0%",
    val direction: String = "None",
    val temperature: Int = 25,
    val membraneThickness: Int = 10,
    val surfaceArea: Int = 90,
    val equilibrium: Boolean = false,
    val prediction: String? = null,
    val isCorrect: Boolean? = null
)

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun TransportSimScreen(modifier: Modifier = Modifier) {
    var simState by remember { mutableStateOf(TransportSimState()) }
    val gson = remember { Gson() }

    Column(
        modifier = modifier.fillMaxSize(),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        // 1. Advanced Interactive Lab (WebView)
        Card(
            modifier = Modifier
                .weight(1.3f)
                .fillMaxWidth()
                .padding(8.dp),
            elevation = CardDefaults.cardElevation(defaultElevation = 6.dp)
        ) {
            AndroidView(
                factory = { context ->
                    WebView(context).apply {
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        webViewClient = WebViewClient()

                        addJavascriptInterface(object {
                            @JavascriptInterface
                            fun onStateChanged(json: String) {
                                try {
                                    val newState = gson.fromJson(json, TransportSimState::class.java)
                                    simState = newState
                                } catch (e: Exception) {}
                            }

                            @JavascriptInterface
                            fun onPrediction(choice: String, correct: Boolean) {
                                // Logic to feed into Adaptive Learning System / Gamification
                            }
                        }, "BioMateInterface")

                        loadUrl("file:///android_asset/Transport_Simulation.html")
                    }
                },
                modifier = Modifier.fillMaxSize()
            )
        }

        // 2. Adaptive AI Tutor Panel
        // Injects the current physical state and learner's prediction into the AI context.
        SimulationAiPanel(
            simulation = "Membrane Transport",
            stateSummary = "Mode: ${simState.mode}; " +
                    "Temp: ${simState.temperature}°C; " +
                    "Grad: ${simState.gradient}; " +
                    "Equilibrium: ${simState.equilibrium}; " +
                    "Prediction: ${simState.prediction ?: "None"} (Correct: ${simState.isCorrect ?: "N/A"})",
            modifier = Modifier
                .weight(0.9f)
                .padding(8.dp)
        )
    }
}
