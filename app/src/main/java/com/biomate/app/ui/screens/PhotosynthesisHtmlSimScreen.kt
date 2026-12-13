package com.biomate.app.ui.screens

import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import com.biomate.app.data.AppContainer
import com.biomate.app.data.repository.TrialExplanationResult
import com.biomate.app.ui.components.SimulationAiPanel
import kotlinx.coroutines.launch

@Composable
fun PhotosynthesisHtmlSimScreen(modifier: Modifier = Modifier) {
    val scope=rememberCoroutineScope()
    Column(modifier){
        AndroidView(modifier=Modifier.weight(1f).fillMaxWidth(),factory={context->WebView(context).apply{
            webViewClient=WebViewClient(); settings.javaScriptEnabled=true; settings.domStorageEnabled=true
            addJavascriptInterface(object{
                @JavascriptInterface fun saveTrial(paramsSummary:String,ratePercent:Double,limitingFactor:String){scope.launch{AppContainer.simulationTrialRepository.saveTrial("Photosynthesis","Trial ${System.currentTimeMillis()%10000}",paramsSummary,ratePercent,limitingFactor)}}
                @JavascriptInterface fun explainTrial(paramsSummary:String,ratePercent:Double,limitingFactor:String){scope.launch{val result=AppContainer.simulationRepository.explainTrial("Photosynthesis",paramsSummary,ratePercent,limitingFactor);val message=when(result){is TrialExplanationResult.Success->result.explanation;is TrialExplanationResult.Error->result.message};post{val escaped=message.replace("'","\\'");loadUrl("javascript:if(window.setAIExplanation) window.setAIExplanation('$escaped')")}}}
            },"Android")
            loadUrl("file:///android_asset/photosynthesis_lab.html")
        }})
        SimulationAiPanel("Photosynthesis", "Interactive photosynthesis laboratory. Focus on light, carbon dioxide, water, temperature and limiting factors.")
    }
}
