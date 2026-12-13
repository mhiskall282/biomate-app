package com.biomate.app.ui.screens

import android.annotation.SuppressLint
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewmodel.compose.viewModel
import com.biomate.app.ui.components.SimulationAiPanel
import com.google.gson.Gson
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow

data class GeneticsSimState(
    val mode: String = "mono",
    val p1: String = "Yy",
    val p2: String = "Yy",
    val p1Pheno: String = "Yellow",
    val p2Pheno: String = "Yellow"
)

class GeneticsSimViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(GeneticsSimState())
    val uiState = _uiState.asStateFlow()

    fun updateState(json: String) {
        try {
            _uiState.value = Gson().fromJson(json, GeneticsSimState::class.java)
        } catch (e: Exception) { }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun GeneticsSimScreen(
    modifier: Modifier = Modifier,
    viewModel: GeneticsSimViewModel = viewModel()
) {
    val state by viewModel.uiState.collectAsState()

    Scaffold(
        topBar = {
            TopAppBar(title = { Text("BioMate Lab: Genetics") })
        }
    ) { padding ->
        Column(modifier = modifier.padding(padding).fillMaxSize()) {
            // Simulation Area
            Card(
                modifier = Modifier.weight(1.3f).fillMaxWidth().padding(8.dp),
                elevation = CardDefaults.cardElevation(defaultElevation = 4.dp)
            ) {
                AndroidView(
                    factory = { context ->
                        WebView(context).apply {
                            settings.javaScriptEnabled = true
                            webViewClient = WebViewClient()
                            addJavascriptInterface(object {
                                @JavascriptInterface
                                fun onStateChanged(json: String) {
                                    viewModel.updateState(json)
                                }
                            }, "BioMateInterface")
                            loadUrl("file:///android_asset/genetics_lab.html")
                        }
                    },
                    modifier = Modifier.fillMaxSize()
                )
            }

            // Unified AI Panel - Replaces previous fragmented logic
            SimulationAiPanel(
                simulation = "Genetics",
                stateSummary = "Mode: ${if(state.mode == "mono") "Monohybrid" else "Dihybrid"}; " +
                        "Parent 1: ${state.p1} (${state.p1Pheno}); " +
                        "Parent 2: ${state.p2} (${state.p2Pheno})",
                modifier = Modifier.weight(1f).padding(8.dp)
            )
        }
    }
}
