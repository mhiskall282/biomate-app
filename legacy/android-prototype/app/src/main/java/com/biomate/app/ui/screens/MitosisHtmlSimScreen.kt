package com.biomate.app.ui.screens

import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import com.biomate.app.data.AppContainer
import com.biomate.app.ui.components.SimulationAiPanel
import com.google.gson.Gson
import kotlinx.coroutines.launch

/**
 * Capture state from Mitosis HTML lab for the unified AI context.
 */
data class MitosisSimState(
    val stage: String = "Initial",
    val score: Int = 0,
    val predictionMade: Boolean = false
)

@Composable
fun MitosisHtmlSimScreen(modifier: Modifier = Modifier) {
    val scope = rememberCoroutineScope()
    var simState by remember { mutableStateOf(MitosisSimState()) }
    val gson = remember { Gson() }

    Column(modifier) {
        AndroidView(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            factory = { context ->
                WebView(context).apply {
                    webViewClient = WebViewClient()
                    settings.javaScriptEnabled = true
                    settings.domStorageEnabled = true

                    addJavascriptInterface(object {
                        @JavascriptInterface
                        fun onMitosisComplete(allCorrect: Boolean) {
                            scope.launch { AppContainer.gamificationRepository.recordSimulationCompleted(allCorrect) }
                        }

                        @JavascriptInterface
                        fun onStateChanged(json: String) {
                            try {
                                simState = gson.fromJson(json, MitosisSimState::class.java)
                            } catch (e: Exception) {}
                        }
                    }, "Android")

                    loadUrl("file:///android_asset/mitosis_lab.html")
                }
            }
        )

        // Unified AI Panel with dynamic state summary
        SimulationAiPanel(
            simulation = "Mitosis",
            stateSummary = "Stage: ${simState.stage}; Score: ${simState.score}; Prediction Made: ${simState.predictionMade}"
        )
    }
}
