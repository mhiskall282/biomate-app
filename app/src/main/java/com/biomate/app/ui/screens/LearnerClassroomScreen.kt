package com.biomate.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.biomate.app.BuildConfig
import com.biomate.app.data.remote.BackendActivityRequest
import com.biomate.app.data.remote.BackendLiveResponse
import com.biomate.app.data.remote.NetworkModule
import kotlinx.coroutines.launch

@Composable
fun LearnerClassroomScreen(modifier: Modifier=Modifier){
    val scope = rememberCoroutineScope()
    var code by remember{mutableStateOf("")}; var name by remember{mutableStateOf("")}; var learnerId by remember{mutableStateOf("learner-${System.currentTimeMillis()%100000}")}; var topic by remember{mutableStateOf("")}; var live by remember{mutableStateOf<BackendLiveResponse?>(null)}; var error by remember{mutableStateOf<String?>(null)}
    Column(modifier.padding(20.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
        Text("Join Classroom",style=MaterialTheme.typography.headlineSmall)
        OutlinedTextField(name,{name=it},label={Text("Your name")},modifier=Modifier.fillMaxWidth())
        OutlinedTextField(code,{code=it.uppercase()},label={Text("Class code")},modifier=Modifier.fillMaxWidth())
        OutlinedTextField(topic,{topic=it},label={Text("Current topic (optional)")},modifier=Modifier.fillMaxWidth())
        Button(onClick={
            if(BuildConfig.USE_BACKEND_PROXY) {
                scope.launch {
                    runCatching {
                        NetworkModule.backendService.join(code,BuildConfig.BACKEND_APP_TOKEN,BackendActivityRequest(learnerId,name,"Online",topic,0))
                    }.onSuccess{live=it}.onFailure{error=it.message}
                }
            } else error="Enable the backend proxy to join a live classroom."
        },enabled=name.isNotBlank()&&code.isNotBlank(),modifier=Modifier.fillMaxWidth()){Text("Join class")}
        live?.let{ Card(Modifier.fillMaxWidth()){Column(Modifier.padding(14.dp)){Text("Connected to ${it.code}",style=MaterialTheme.typography.titleMedium);Text("Assignments: ${it.assignments.size}");it.assignments.forEach{a->Text("• ${a.title}: ${a.topic}")}}} }
        error?.let{Text(it,color=MaterialTheme.colorScheme.error)}
    }
}
