package com.culturalbio.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun HomeScreen(modifier: Modifier = Modifier) {
    Column(
        modifier = modifier.fillMaxSize().padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("BioMate", style = MaterialTheme.typography.headlineLarge)
        Text(
            "A curriculum-driven Biology learning environment for Ghanaian learners — connecting source content, assessment, diagnosis, intervention and mastery.",
            style = MaterialTheme.typography.bodyLarge
        )
        Card {
            Column(Modifier.padding(16.dp)) {
                Text("Topics", style = MaterialTheme.typography.titleMedium)
                Text("Explore Strand → Sub-strand → Topic → source learning content → assessment.")
            }
        }
        Card {
            Column(Modifier.padding(16.dp)) {
                Text("Adaptive learning", style = MaterialTheme.typography.titleMedium)
                Text("Quiz attempts are stored at concept level so BioMate can identify strengths, repeated errors and areas requiring reinforcement.")
            }
        }
        Card {
            Column(Modifier.padding(16.dp)) {
                Text("AI Tutor + simulations", style = MaterialTheme.typography.titleMedium)
                Text("The topic becomes the context for AI enquiry, supplementary video, and relevant interactive simulations.")
            }
        }
    }
}
