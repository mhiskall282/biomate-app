package com.biomate.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.biomate.app.BuildConfig
import com.biomate.app.data.remote.BackendAssignmentRequest
import com.biomate.app.data.remote.BackendLiveResponse
import com.biomate.app.data.remote.NetworkModule
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun ClassroomScreen(modifier: Modifier = Modifier) {
    var code by remember { mutableStateOf("SHS2BIO") }
    var assignmentTitle by remember { mutableStateOf("AI Biology Quiz") }
    var topic by remember { mutableStateOf("Photosynthesis") }
    var live by remember { mutableStateOf<BackendLiveResponse?>(null) }
    var message by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(code, BuildConfig.USE_BACKEND_PROXY) {
        while (true) {
            if (BuildConfig.USE_BACKEND_PROXY && code.isNotBlank()) {
                runCatching { NetworkModule.backendService.live(code.trim(), BuildConfig.BACKEND_APP_TOKEN) }
                    .onSuccess { live = it }
                    .onFailure { message = it.message }
            }
            delay(5000)
        }
    }

    Column(
        modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Facilitator Classroom", style = MaterialTheme.typography.headlineSmall)
        Text(
            "Live learner monitoring, assignment distribution and AI assessment scheduling.",
            style = MaterialTheme.typography.bodyMedium
        )
        OutlinedTextField(
            value = code,
            onValueChange = { code = it.uppercase() },
            label = { Text("Class code") },
            modifier = Modifier.fillMaxWidth()
        )

        if (!BuildConfig.USE_BACKEND_PROXY) {
            Text(
                "Live sync is disabled. Set USE_BACKEND_PROXY=true and point BACKEND_BASE_URL to the BioMate server.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error
            )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            Button(
                onClick = {
                    scope.launch {
                        runCatching { NetworkModule.backendService.live(code, BuildConfig.BACKEND_APP_TOKEN) }
                            .onSuccess { live = it }
                            .onFailure { message = it.message }
                    }
                },
                modifier = Modifier.weight(1f)
            ) {
                Text("Refresh")
            }
            Button(
                onClick = {
                    scope.launch {
                        runCatching {
                            NetworkModule.backendService.createAssignment(
                                code,
                                BuildConfig.BACKEND_APP_TOKEN,
                                BackendAssignmentRequest(assignmentTitle, topic, System.currentTimeMillis() + 86400000)
                            )
                        }.onSuccess { live = it }.onFailure { message = it.message }
                    }
                },
                modifier = Modifier.weight(1f)
            ) {
                Text("Schedule")
            }
        }

        OutlinedTextField(
            value = assignmentTitle,
            onValueChange = { assignmentTitle = it },
            label = { Text("Assignment title") },
            modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = topic,
            onValueChange = { topic = it },
            label = { Text("Topic") },
            modifier = Modifier.fillMaxWidth()
        )

        Text("Learners online: ${live?.learners?.size ?: 0}", style = MaterialTheme.typography.titleMedium)
        live?.learners?.forEach { learner ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(14.dp)) {
                    Text(learner.learnerName, style = MaterialTheme.typography.titleMedium)
                    Text(
                        "${learner.activity} • ${learner.topic.ifBlank { "No topic" }} • ${learner.progress}%",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        }

        Text("Assignments", style = MaterialTheme.typography.titleMedium)
        live?.assignments?.forEach { a ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(14.dp)) {
                    Text(a.title)
                    Text(a.topic, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
        message?.let { Text(it, color = MaterialTheme.colorScheme.error) }
    }
}
