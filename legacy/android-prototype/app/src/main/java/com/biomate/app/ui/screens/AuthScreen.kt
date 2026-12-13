package com.biomate.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.School
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.biomate.app.viewmodel.AppModeViewModel

@Composable
fun AuthScreen(appMode: AppModeViewModel) {
    Column(
        modifier = Modifier.fillMaxSize().padding(28.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text("BioMate", style = MaterialTheme.typography.displaySmall, color = MaterialTheme.colorScheme.primary)
        Text("AI-Powered Biology Learning", style = MaterialTheme.typography.bodyLarge)
        Text("Choose your learning role", modifier = Modifier.padding(top = 28.dp, bottom = 16.dp))

        Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)) {
            Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Button(onClick = { appMode.login(false) }, modifier = Modifier.fillMaxWidth()) {
                    Icon(Icons.Filled.School, contentDescription = null)
                    Text("  Learner Login")
                }
                Text("Access curriculum topics, AI tutoring, simulations, quizzes and progress.", style = MaterialTheme.typography.bodySmall)
            }
        }
        Card(modifier = Modifier.fillMaxWidth().padding(top = 14.dp)) {
            Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Button(onClick = { appMode.login(true) }, modifier = Modifier.fillMaxWidth()) {
                    Icon(Icons.Filled.Groups, contentDescription = null)
                    Text("  Facilitator Login")
                }
                Text("Manage classes, assignments, live learner activity and AI-assisted assessment.", style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}
