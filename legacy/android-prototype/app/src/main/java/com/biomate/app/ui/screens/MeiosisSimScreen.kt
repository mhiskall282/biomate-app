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
 * Data structure to receive state updates from the Meiosis HTML simulation
 */
data class MeiosisSimState(
    val stage: String = "Interphase",
    val description: String = "DNA is replicated before meiosis begins.",
    val crossingOver: Boolean = true
)

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun MeiosisSimScreen(modifier: Modifier = Modifier) {
    var simState by remember { mutableStateOf(MeiosisSimState()) }
    val gson = remember { Gson() }

    Column(
        modifier = modifier.fillMaxSize(),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        // 1. Interactive SVG Lab (WebView)
        Card(
            modifier = Modifier
                .weight(1.3f)
                .fillMaxWidth()
                .padding(8.dp),
            elevation = CardDefaults.cardElevation(defaultElevation = 4.dp)
        ) {
            AndroidView(
                factory = { context ->
                    WebView(context).apply {
                        settings.javaScriptEnabled = true
                        webViewClient = WebViewClient()

                        // Bridge between JavaScript and Kotlin
                        addJavascriptInterface(object {
                            @JavascriptInterface
                            fun onStateChanged(json: String) {
                                try {
                                    val newState = gson.fromJson(json, MeiosisSimState::class.java)
                                    simState = newState
                                } catch (e: Exception) {
                                    // Handle parsing error
                                }
                            }
                        }, "BioMateInterface")

                        loadUrl("file:///android_asset/Meiosis_Simulation.html")
                    }
                },
                modifier = Modifier.fillMaxSize()
            )
        }

        // 2. Ask BioMate AI Panel
        SimulationAiPanel(
            simulation = "Meiosis",
            stateSummary = "Stage: ${simState.stage}; " +
                    "Action: ${simState.description}; " +
                    "Crossing Over: ${if (simState.crossingOver) "Active" else "Disabled"}",
            modifier = Modifier
                .weight(1f)
                .padding(8.dp)
        )
    }
}
