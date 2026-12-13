package com.biomate.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.biomate.app.ui.components.EmptyState
import com.biomate.app.viewmodel.WorkspaceViewModel
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun WorkspaceScreen(
    modifier: Modifier = Modifier,
    onOpenLesson: (Long) -> Unit,
    viewModel: WorkspaceViewModel = viewModel()
) {
    val state = viewModel.uiState
    val dateFormat = remember { SimpleDateFormat("MMM d, yyyy", Locale.US) }
    val filtered = if (state.searchQuery.isBlank()) state.lessons
        else state.lessons.filter { it.topic.contains(state.searchQuery, ignoreCase = true) }

    Column(modifier = modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(text = "Workspace", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "Your saved lessons, organized by topic.",
            style = MaterialTheme.typography.bodyMedium
        )

        OutlinedTextField(
            value = state.searchQuery,
            onValueChange = viewModel::onSearchQueryChanged,
            label = { Text("Search by topic") },
            modifier = Modifier.fillMaxWidth()
        )

        if (filtered.isEmpty()) {
            EmptyState(
                icon = Icons.Filled.MenuBook,
                title = if (state.lessons.isEmpty()) "No saved lessons yet" else "No lessons match \"${state.searchQuery}\"",
                subtitle = if (state.lessons.isEmpty())
                    "Generate a simulation in the Simulate tab, then tap \"Save to Workspace.\""
                else "Try a different search term."
            )
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(filtered, key = { it.id }) { lesson ->
                    Card(
                        modifier = Modifier.fillMaxWidth().clickable { onOpenLesson(lesson.id) }
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Text(text = lesson.topic, style = MaterialTheme.typography.titleSmall)
                            Text(
                                text = "${lesson.pedagogyStyle} \u00b7 ${lesson.languageDifficulty} \u00b7 " +
                                    dateFormat.format(Date(lesson.createdAt)),
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                            )
                            if (lesson.quizJson != null) {
                                Text(
                                    text = "Includes quiz",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.primary
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
