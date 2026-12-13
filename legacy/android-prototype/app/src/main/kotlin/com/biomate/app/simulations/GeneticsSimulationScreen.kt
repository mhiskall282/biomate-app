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

data class GeneticsState(
    val mode: String = "mono",
    val p1: String = "Yy",
    val p2: String = "Yy",
    val p1Pheno: String = "Yellow",
    val p2Pheno: String = "Yellow"
)

class GeneticsViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(GeneticsState())
    val uiState = _uiState.asStateFlow()

    private val _aiResponse = MutableStateFlow<String?>(null)
    val aiResponse = _aiResponse.asStateFlow()

    private val _isAnalyzing = MutableStateFlow(false)
    val isAnalyzing = _isAnalyzing.asStateFlow()

    fun updateState(json: String) {
        try {
            _uiState.value = Gson().fromJson(json, GeneticsState::class.java)
        } catch (e: Exception) { }
    }

    fun askBioMate() {
        _isAnalyzing.value = true
        val state = _uiState.value
        
        val insight = if (state.mode == "mono") {
            "You are performing a Monohybrid cross (${state.p1} x ${state.p2}). This follows Mendel's Law of Segregation, where alleles separate into gametes. Since both parents are ${state.p1Pheno}, notice how the recessive trait might reappear in the offspring if both carry the 'y' allele."
        } else {
            "This Dihybrid cross (${state.p1} x ${state.p2}) demonstrates Mendel's Law of Independent Assortment. Genes for seed color and shape are inherited independently, leading to more varied phenotypic combinations like the classic 9:3:3:1 ratio if both are double heterozygotes."
        }

        _aiResponse.value = "BioMate: $insight"
        _isAnalyzing.value = false
    }

    fun clearResponse() {
        _aiResponse.value = null
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun GeneticsSimulationScreen(
    viewModel: GeneticsViewModel = viewModel()
) {
    val state by viewModel.uiState.collectAsState()
    val aiResponse by viewModel.aiResponse.collectAsState()
    val isAnalyzing by viewModel.isAnalyzing.collectAsState()

    Scaffold(
        topBar = {
            TopAppBar(title = { Text("BioMate Lab: Genetics") })
        }
    ) { padding ->
        Column(modifier = Modifier.padding(padding).fillMaxSize()) {
            Box(modifier = Modifier.weight(1.5f).fillMaxWidth()) {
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

            Surface(
                modifier = Modifier.weight(1f).fillMaxWidth(),
                color = MaterialTheme.colorScheme.secondaryContainer,
                shadowElevation = 4.dp
            ) {
                Column(
                    modifier = Modifier.padding(16.dp).fillMaxSize(),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    if (aiResponse != null) {
                        Text("BioMate Genetics Tutor", style = MaterialTheme.typography.titleMedium)
                        Spacer(Modifier.height(8.dp))
                        Text(aiResponse!!, style = MaterialTheme.typography.bodyMedium)
                        Spacer(Modifier.weight(1f))
                        Button(onClick = { viewModel.clearResponse() }) { Text("Resume Lab") }
                    } else {
                        Text("Current Cross Analysis", style = MaterialTheme.typography.headlineSmall)
                        Spacer(Modifier.height(8.dp))
                        
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                            GeneticsInfoBox("Parent 1", state.p1, state.p1Pheno)
                            Text("×", style = MaterialTheme.typography.headlineMedium)
                            GeneticsInfoBox("Parent 2", state.p2, state.p2Pheno)
                        }

                        Spacer(Modifier.weight(1f))
                        Button(
                            onClick = { viewModel.askBioMate() },
                            modifier = Modifier.fillMaxWidth(),
                            enabled = !isAnalyzing
                        ) {
                            if (isAnalyzing) CircularProgressIndicator(modifier = Modifier.size(24.dp), color = MaterialTheme.colorScheme.onPrimary)
                            else Text("Ask BioMate about this Cross")
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun GeneticsInfoBox(label: String, genotype: String, phenotype: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
        Text(genotype, style = MaterialTheme.typography.titleLarge)
        Text(phenotype, style = MaterialTheme.typography.bodySmall)
    }
}
