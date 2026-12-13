package com.biomate.app.simulations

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
import com.google.gson.Gson
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Data class to capture the state of the simulation from JavaScript.
 */
data class TransportState(
    val mode: String = "Simple Diffusion",
    val outsideConcentration: String = "80",
    val insideConcentration: String = "20",
    val gradient: String = "60%",
    val direction: String = "Outside -> Inside"
)

class TransportViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(TransportState())
    val uiState = _uiState.asStateFlow()

    private val _aiResponse = MutableStateFlow<String?>(null)
    val aiResponse = _aiResponse.asStateFlow()

    private val _isAnalyzing = MutableStateFlow(false)
    val isAnalyzing = _isAnalyzing.asStateFlow()

    fun updateState(json: String) {
        try {
            _uiState.value = Gson().fromJson(json, TransportState::class.java)
        } catch (e: Exception) {
            // Handle parsing error
        }
    }

    fun askBioMate() {
        _isAnalyzing.value = true
        val state = _uiState.value
        
        // This is where you'd call your OpenAI repository or API.
        // For this implementation, we construct a biologically accurate response based on the state.
        val explanation = when(state.mode) {
            "Simple Diffusion" -> "In Simple Diffusion, molecules move down their concentration gradient directly through the membrane. Since Outside is ${state.outsideConcentration}% and Inside is ${state.insideConcentration}%, they move ${state.direction} until equilibrium is reached."
            "Facilitated" -> "Facilitated Diffusion uses protein channels. The ${state.gradient} gradient is the driving force, but the molecules are too large or polar to pass through the lipid bilayer directly."
            "Osmosis" -> "Osmosis is the movement of water. Water moves toward the higher solute concentration (${if (state.outsideConcentration.toInt() > state.insideConcentration.toInt()) "Outside" else "Inside"}) to balance the water potential."
            "Active Transport" -> "Active Transport uses ATP to pump molecules against the gradient. This is why you see movement ${state.direction} even though the concentration is higher on that side."
            else -> "BioMate is analyzing the molecular movement..."
        }

        // Simulate delay or network call
        _aiResponse.value = "BioMate: $explanation"
        _isAnalyzing.value = false
    }

    fun clearResponse() {
        _aiResponse.value = null
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun TransportSimulationScreen(
    viewModel: TransportViewModel = viewModel()
) {
    val state by viewModel.uiState.collectAsState()
    val aiResponse by viewModel.aiResponse.collectAsState()
    val isAnalyzing by viewModel.isAnalyzing.collectAsState()

    Scaffold(
        topBar = {
            TopAppBar(title = { Text("BioMate Lab: Transport") })
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .padding(padding)
                .fillMaxSize()
        ) {
            // Simulation Area (WebView)
            Box(
                modifier = Modifier
                    .weight(1.5f)
                    .fillMaxWidth()
            ) {
                AndroidView(
                    factory = { context ->
                        WebView(context).apply {
                            settings.javaScriptEnabled = true
                            webViewClient = WebViewClient()
                            
                            // Interface to receive updates from the HTML simulation
                            addJavascriptInterface(object {
                                @JavascriptInterface
                                fun onStateChanged(json: String) {
                                    viewModel.updateState(json)
                                }
                            }, "BioMateInterface")
                            
                            loadUrl("file:///android_asset/Transport_Simulation.html")
                        }
                    },
                    modifier = Modifier.fillMaxSize()
                )
            }

            // AI Insight Area
            Surface(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                color = MaterialTheme.colorScheme.surfaceVariant,
                shadowElevation = 8.dp
            ) {
                Column(
                    modifier = Modifier
                        .padding(16.dp)
                        .fillMaxSize(),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    if (aiResponse != null) {
                        Text(
                            text = "BioMate Insight:",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Spacer(Modifier.height(8.dp))
                        Text(text = aiResponse!!)
                        Spacer(Modifier.weight(1f))
                        Button(onClick = { viewModel.clearResponse() }) {
                            Text("Got it")
                        }
                    } else {
                        Text(
                            text = "Simulation Analysis",
                            style = MaterialTheme.typography.titleLarge
                        )
                        Spacer(Modifier.height(16.dp))
                        
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                            InfoChip(label = "Mode", value = state.mode)
                            InfoChip(label = "Gradient", value = state.gradient)
                        }
                        
                        Spacer(Modifier.height(24.dp))
                        
                        Button(
                            onClick = { viewModel.askBioMate() },
                            modifier = Modifier.fillMaxWidth(),
                            enabled = !isAnalyzing
                        ) {
                            if (isAnalyzing) {
                                CircularProgressIndicator(modifier = Modifier.size(24.dp))
                            } else {
                                Text("Ask BioMate to explain this")
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun InfoChip(label: String, value: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(text = label, style = MaterialTheme.typography.labelSmall)
        Text(text = value, style = MaterialTheme.typography.bodyLarge, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)
    }
}
