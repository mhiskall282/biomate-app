package com.biomate.app.ui.screens

import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Quiz
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import coil.compose.AsyncImage
import com.biomate.app.ui.components.QuizQuestionCard
import com.biomate.app.ui.components.TypingIndicator
import com.biomate.app.util.TextToSpeechHelper
import com.biomate.app.util.rememberVoiceInputLauncher
import com.biomate.app.viewmodel.AccessibilityViewModel
import com.biomate.app.viewmodel.AppModeViewModel
import com.biomate.app.viewmodel.ChatViewModel
import com.biomate.app.viewmodel.languageDifficultyOptions
import com.biomate.app.viewmodel.pedagogyStyleOptions

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatbotScreen(
    modifier: Modifier = Modifier,
    accessibility: AccessibilityViewModel,
    appMode: AppModeViewModel,
    initialTopic: String = "",
    viewModel: ChatViewModel = viewModel()
) {
    val state = viewModel.uiState
    val context = LocalContext.current
    val tts = remember { TextToSpeechHelper(context) }

    DisposableEffect(Unit) { onDispose { tts.shutdown() } }

    // Applied once per navigation to this screen with a non-blank topic
    // (e.g. tapping Home's "Today's recommendation" or a due review) - -
    // doesn't fight with the user's own typing since it only fires when
    // initialTopic itself changes, not on every recomposition.
    LaunchedEffect(initialTopic) {
        if (initialTopic.isNotBlank()) viewModel.onTopicChanged(initialTopic)
    }

    LaunchedEffect(state.result) {
        if (accessibility.readAloudByDefault) {
            state.result?.let { tts.speak(it) }
        }
    }

    val touchTargetHeight = if (accessibility.largerTouchTargets) 64.dp else 48.dp
    val topicVoiceInput = rememberVoiceInputLauncher { viewModel.onTopicChanged(it) }
    val contextVoiceInput = rememberVoiceInputLauncher { viewModel.onCulturalContextChanged(it) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(20.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(text = "AI Simulation Generator", style = MaterialTheme.typography.headlineSmall)

        Row(verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = state.topic,
                onValueChange = viewModel::onTopicChanged,
                label = { Text("Biology topic (e.g. Osmosis, Photosynthesis)") },
                modifier = Modifier.weight(1f)
            )
            if (accessibility.voiceInputEnabled) {
                IconButton(
                    onClick = topicVoiceInput,
                    modifier = Modifier.height(touchTargetHeight)
                        .semantics { contentDescription = "Dictate biology topic by voice" }
                ) { Icon(Icons.Filled.Mic, contentDescription = null) }
            }
        }

        Row(verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = state.culturalContext,
                onValueChange = viewModel::onCulturalContextChanged,
                label = { Text("Preferred cultural angle (optional)") },
                modifier = Modifier.weight(1f)
            )
            if (accessibility.voiceInputEnabled) {
                IconButton(
                    onClick = contextVoiceInput,
                    modifier = Modifier.height(touchTargetHeight)
                        .semantics { contentDescription = "Dictate cultural angle by voice" }
                ) { Icon(Icons.Filled.Mic, contentDescription = null) }
            }
        }

        // Teacher-only: the fields that shape HOW the AI teaches, not just
        // WHAT it teaches. Kept out of Student mode to keep that interface
        // focused on consuming content rather than authoring it.
        if (appMode.isTeacherMode) {
            OutlinedTextField(
                value = state.learnerAge,
                onValueChange = viewModel::onLearnerAgeChanged,
                label = { Text("Learner age/level (optional, e.g. \"15-17\")") },
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = state.learningObjective,
                onValueChange = viewModel::onLearningObjectiveChanged,
                label = { Text("Learning objective (optional)") },
                modifier = Modifier.fillMaxWidth()
            )
            DropdownField(
                label = "Language difficulty",
                selected = state.languageDifficulty,
                options = languageDifficultyOptions,
                onSelected = viewModel::onLanguageDifficultyChanged
            )
            DropdownField(
                label = "Pedagogy style",
                selected = state.pedagogyStyle,
                options = pedagogyStyleOptions,
                onSelected = viewModel::onPedagogyStyleChanged
            )
        }

        Button(
            onClick = { viewModel.generateSimulation(accessibility.simplifiedLanguageMode) },
            enabled = !state.isLoading,
            modifier = Modifier.fillMaxWidth().height(touchTargetHeight)
        ) {
            Text(if (state.isLoading) "Generating..." else "Generate Simulation")
        }

        if (state.isLoading) TypingIndicator(modifier = Modifier.padding(vertical = 4.dp))

        state.error?.let { Text(text = it, color = Color.Red) }

        state.result?.let { result ->
            if (state.resultFromCache) {
                Text(
                    text = "Showing a cached result (you're offline).",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.secondary
                )
            }
            Row(verticalAlignment = Alignment.Top) {
                Text(
                    text = result,
                    style = MaterialTheme.typography.bodyLarge,
                    modifier = Modifier.weight(1f).padding(top = 8.dp)
                )
                IconButton(
                    onClick = { tts.speak(result) },
                    modifier = Modifier.semantics { contentDescription = "Read the generated simulation aloud" }
                ) { Icon(Icons.Filled.VolumeUp, contentDescription = null) }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    onClick = viewModel::generateIllustration,
                    enabled = !state.imageLoading,
                    modifier = Modifier.weight(1f).height(touchTargetHeight)
                ) { Text(if (state.imageLoading) "Drawing..." else "\uD83D\uDDBC\uFE0F Illustration") }
                OutlinedButton(
                    onClick = viewModel::findRelatedVideos,
                    enabled = !state.videosLoading,
                    modifier = Modifier.weight(1f).height(touchTargetHeight)
                ) { Text(if (state.videosLoading) "Searching..." else "\uD83C\uDFAC Videos") }
            }

            if (state.imageLoading) CircularProgressIndicator()
            state.imageError?.let { Text(text = it, color = Color.Red) }
            state.imageBase64?.let { b64 ->
                val bytes = remember(b64) { Base64.decode(b64, Base64.DEFAULT) }
                val bitmap = remember(bytes) { BitmapFactory.decodeByteArray(bytes, 0, bytes.size) }
                if (bitmap != null) {
                    Image(
                        bitmap = bitmap.asImageBitmap(),
                        contentDescription = "AI-generated illustration for: ${state.topic}",
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxWidth().height(220.dp).clip(RoundedCornerShape(12.dp))
                    )
                }
            }

            if (state.videosLoading) CircularProgressIndicator()
            state.videosError?.let { Text(text = it, color = Color.Red) }
            state.videos.forEach { video ->
                val videoId = video.id.videoId
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                        .clickable(enabled = videoId != null) {
                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/watch?v=$videoId")))
                        }
                        .semantics { contentDescription = "Open video: ${video.snippet.title}" }
                ) {
                    AsyncImage(
                        model = video.snippet.thumbnails.medium?.url,
                        contentDescription = null,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.size(width = 96.dp, height = 64.dp).clip(RoundedCornerShape(8.dp))
                    )
                    Column(modifier = Modifier.padding(start = 10.dp)) {
                        Text(text = video.snippet.title, style = MaterialTheme.typography.bodyMedium)
                        Text(text = video.snippet.channelTitle, style = MaterialTheme.typography.bodySmall, color = Color.Gray)
                    }
                }
            }

            HorizontalDivider(modifier = Modifier.padding(vertical = 6.dp))

            // - - - Quiz - --
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    onClick = viewModel::generateQuiz,
                    enabled = !state.quizLoading,
                    modifier = Modifier.weight(1f).height(touchTargetHeight)
                ) {
                    Icon(Icons.Filled.Quiz, contentDescription = null, modifier = Modifier.size(18.dp))
                    Text(" " + if (state.quizLoading) "Writing quiz..." else "Generate Quiz")
                }
                if (appMode.isTeacherMode) {
                    OutlinedButton(
                        onClick = viewModel::saveToWorkspace,
                        enabled = !state.isSaving && state.savedLessonId == null,
                        modifier = Modifier.weight(1f).height(touchTargetHeight)
                    ) {
                        Icon(Icons.Filled.Save, contentDescription = null, modifier = Modifier.size(18.dp))
                        Text(" " + when {
                            state.isSaving -> "Saving..."
                            state.savedLessonId != null -> "Saved to Workspace"
                            else -> "Save to Workspace"
                        })
                    }
                }
            }

            if (state.quizLoading) TypingIndicator(modifier = Modifier.padding(vertical = 4.dp))
            state.quizError?.let { Text(text = it, color = Color.Red) }

            state.quiz?.let { quiz ->
                val answeredCount = quiz.questions.indices.count { state.quizAnswers.containsKey(it) }
                if (!state.quizSubmitted) {
                    val progressValue = if (quiz.questions.isEmpty()) 0f else answeredCount.toFloat() / quiz.questions.size
                    LinearProgressIndicator(
                        progress = progressValue,
                        modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp)
                    )
                    Text(
                        text = "$answeredCount of ${quiz.questions.size} answered",
                        style = MaterialTheme.typography.labelSmall
                    )
                } else {
                    Text(
                        text = "Score: ${state.quizScorePercent?.toInt() ?: 0}% (auto-graded questions only)",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                }

                quiz.questions.forEachIndexed { index, q ->
                    QuizQuestionCard(
                        index = index,
                        question = q,
                        selectedAnswer = state.quizAnswers[index],
                        submitted = state.quizSubmitted,
                        onSelect = { answer -> viewModel.selectQuizAnswer(index, answer) }
                    )
                }

                if (!state.quizSubmitted) {
                    Button(
                        onClick = viewModel::submitQuiz,
                        modifier = Modifier.fillMaxWidth().height(touchTargetHeight)
                    ) { Text("Submit Quiz") }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DropdownField(
    label: String,
    selected: String,
    options: List<String>,
    onSelected: (String) -> Unit
) {
    var expanded by remember { mutableStateOf(false) }
    ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = it }) {
        OutlinedTextField(
            value = selected,
            onValueChange = {},
            readOnly = true,
            label = { Text(label) },
            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) },
            modifier = Modifier.menuAnchor().fillMaxWidth()
        )
        ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            options.forEach { option ->
                DropdownMenuItem(text = { Text(option) }, onClick = { onSelected(option); expanded = false })
            }
        }
    }
}
