package com.biomate.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Chat
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Science
import androidx.compose.material.icons.filled.Translate
import androidx.compose.material.icons.filled.Whatshot
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.biomate.app.data.AppContainer
import com.biomate.app.ui.components.EmptyState
import com.biomate.app.ui.components.OfflineBanner
import com.biomate.app.viewmodel.AppModeViewModel
import com.biomate.app.viewmodel.HomeViewModel

@Composable
fun HomeScreen(
    modifier: Modifier = Modifier,
    appMode: AppModeViewModel,
    onNavigateToSimulate: (String) -> Unit,
    onNavigateToTranslate: () -> Unit,
    onNavigateToSimulations: () -> Unit,
    onNavigateToIdentify: () -> Unit,
    onNavigateToClassroom: () -> Unit,
    onOpenLesson: (Long) -> Unit,
    viewModel: HomeViewModel = viewModel()
) {
    val state = viewModel.uiState
    val isOnline by AppContainer.connectivityObserver.isOnline.collectAsState(initial = true)

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(20.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        if (!isOnline) OfflineBanner()

        Text(text = "BioMate", style = MaterialTheme.typography.headlineMedium)
        Text(
            text = if (appMode.isTeacherMode)
                "A culturally responsive, AI-assisted companion for Year 1\u20132 Biology."
            else "Explore biology topics, take quizzes, and read lessons in your own language.",
            style = MaterialTheme.typography.bodyLarge
        )

        // - -- Gamification strip - --
        Card(modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier.fillMaxWidth().padding(14.dp),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column {
                    Text(text = "\u2B50 ${state.gamification.totalXp} XP", style = MaterialTheme.typography.titleSmall)
                }
                Column {
                    Row {
                        Icon(Icons.Filled.Whatshot, contentDescription = null, modifier = Modifier.padding(end = 4.dp))
                        Text(text = "${state.gamification.currentStreak}-day streak", style = MaterialTheme.typography.titleSmall)
                    }
                }
                Column {
                    Row {
                        Icon(Icons.Filled.EmojiEvents, contentDescription = null, modifier = Modifier.padding(end = 4.dp))
                        Text(text = "${state.badges.size} badge(s)", style = MaterialTheme.typography.titleSmall)
                    }
                }
            }
        }

        // - -- Weekly challenge - --
        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(text = "This week's challenge", style = MaterialTheme.typography.titleSmall)
                Text(
                    text = "${state.weeklyChallenge.topic} \u2014 earn +${state.weeklyChallenge.bonusXp} bonus XP for a completed quiz",
                    style = MaterialTheme.typography.bodyMedium
                )
                OutlinedButton(onClick = { onNavigateToSimulate(state.weeklyChallenge.topic) }) { Text("Start") }
            }
        }

        // - -- Recommendation (adaptive learning) - --
        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(text = "Today's recommendation", style = MaterialTheme.typography.titleSmall)
                if (state.recommendation != null) {
                    Text(text = state.recommendation.topic, style = MaterialTheme.typography.bodyLarge)
                    Text(text = state.recommendation.reason, style = MaterialTheme.typography.bodySmall)
                    OutlinedButton(onClick = { onNavigateToSimulate(state.recommendation.topic) }) { Text("Start") }
                } else {
                    Text(
                        text = "Generate a lesson and take its quiz \u2014 BioMate will start recommending topics based on your results.",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        }

        // - -- Due reviews (spaced repetition) - --
        if (state.dueReviews.isNotEmpty()) {
            Text(text = "Today's reviews", style = MaterialTheme.typography.titleMedium)
            state.dueReviews.forEach { review ->
                Card(
                    modifier = Modifier.fillMaxWidth().clickable { onNavigateToSimulate(review.topic) }
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(text = "\u2713 ${review.topic}", style = MaterialTheme.typography.bodyMedium)
                        Text(text = "last: ${review.lastScore.toInt()}%", style = MaterialTheme.typography.labelSmall)
                    }
                }
            }
        }

        // - -- Quick actions - --
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(onClick = { onNavigateToSimulate("") }, modifier = Modifier.weight(1f).height(48.dp)) {
                Icon(Icons.Filled.Chat, contentDescription = null, modifier = Modifier.padding(end = 6.dp)); Text("AI Tutor")
            }
            OutlinedButton(onClick = onNavigateToTranslate, modifier = Modifier.weight(1f).height(48.dp)) {
                Icon(Icons.Filled.Translate, contentDescription = null, modifier = Modifier.padding(end = 6.dp)); Text("Translate")
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(onClick = onNavigateToSimulations, modifier = Modifier.weight(1f).height(48.dp)) {
                Icon(Icons.Filled.Science, contentDescription = null, modifier = Modifier.padding(end = 6.dp)); Text("Simulations")
            }
            OutlinedButton(onClick = onNavigateToIdentify, modifier = Modifier.weight(1f).height(48.dp)) {
                Icon(Icons.Filled.CameraAlt, contentDescription = null, modifier = Modifier.padding(end = 6.dp)); Text("Identify")
            }
        }
        OutlinedButton(onClick = onNavigateToClassroom, modifier = Modifier.fillMaxWidth().height(48.dp)) {
            Icon(Icons.Filled.Groups, contentDescription = null, modifier = Modifier.padding(end = 6.dp)); Text(if (appMode.isTeacherMode) "Facilitator Classroom" else "Join Classroom")
        }

        if (appMode.isTeacherMode) {
            Text(text = "Recent lessons", style = MaterialTheme.typography.titleMedium)
            if (state.recentLessons.isEmpty()) {
                EmptyState(
                    icon = Icons.Filled.MenuBook,
                    title = "No lessons yet",
                    subtitle = "Generate a simulation and save it to see it here."
                )
            } else {
                state.recentLessons.forEach { lesson ->
                    Card(modifier = Modifier.fillMaxWidth().clickable { onOpenLesson(lesson.id) }) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Text(text = lesson.topic, style = MaterialTheme.typography.titleSmall)
                            Text(
                                text = lesson.generatedText.take(90) + if (lesson.generatedText.length > 90) "\u2026" else "",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                            )
                        }
                    }
                }
            }
        }

        Text(text = "Bookmarked", style = MaterialTheme.typography.titleMedium)
        if (state.favorites.isEmpty()) {
            EmptyState(
                icon = Icons.Filled.Bookmark,
                title = "Nothing bookmarked yet",
                subtitle = "Tap the bookmark icon on a lesson or translation to pin it here."
            )
        } else {
            state.favorites.forEach { favorite ->
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .let { m -> if (favorite.refType == "lesson") m.clickable { onOpenLesson(favorite.refId) } else m }
                ) {
                    Text(text = favorite.label, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(14.dp))
                }
            }
        }
    }
}
