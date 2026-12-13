package com.biomate.app.ui.screens

import android.content.Intent
import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import androidx.lifecycle.viewmodel.compose.viewModel
import com.biomate.app.util.TextToSpeechHelper
import com.biomate.app.viewmodel.LessonDetailViewModel

@Composable
fun LessonDetailScreen(
    lessonId: Long,
    modifier: Modifier = Modifier,
    onBack: () -> Unit,
    viewModel: LessonDetailViewModel = viewModel()
) {
    val state = viewModel.uiState
    val context = LocalContext.current
    val tts = remember { TextToSpeechHelper(context) }

    DisposableEffect(Unit) { onDispose { tts.shutdown() } }
    LaunchedEffect(lessonId) { viewModel.load(lessonId) }
    LaunchedEffect(state.deleted) { if (state.deleted) onBack() }
    LaunchedEffect(state.exportEvent) {
        state.exportEvent?.let { event ->
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", event.file)
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "application/pdf"
                putExtra(Intent.EXTRA_STREAM, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            context.startActivity(Intent.createChooser(shareIntent, "Share lesson PDF"))
        }
    }

    val lesson = state.lesson ?: run {
        Column(modifier = modifier.fillMaxSize().padding(20.dp)) {
            Text("Loading\u2026")
        }
        return
    }

    Column(
        modifier = modifier.fillMaxSize().padding(20.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowBack, contentDescription = "Back to Workspace") }
            Text(text = lesson.topic, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.weight(1f))
            IconButton(onClick = viewModel::toggleFavorite) {
                Icon(
                    if (state.isFavorite) Icons.Filled.Bookmark else Icons.Filled.BookmarkBorder,
                    contentDescription = if (state.isFavorite) "Remove from favorites" else "Add to favorites"
                )
            }
        }

        Text(
            text = "${lesson.pedagogyStyle} \u00b7 ${lesson.languageDifficulty}" +
                (if (lesson.learnerAge.isNotBlank()) " \u00b7 Age ${lesson.learnerAge}" else ""),
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
        )

        Row(verticalAlignment = Alignment.Top) {
            Text(text = lesson.generatedText, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
            IconButton(onClick = { tts.speak(lesson.generatedText) }) {
                Icon(Icons.Filled.VolumeUp, contentDescription = "Read lesson aloud")
            }
        }

        lesson.imageBase64?.let { b64 ->
            val bytes = remember(b64) { Base64.decode(b64, Base64.DEFAULT) }
            val bitmap = remember(bytes) { BitmapFactory.decodeByteArray(bytes, 0, bytes.size) }
            if (bitmap != null) {
                Image(
                    bitmap = bitmap.asImageBitmap(),
                    contentDescription = "Illustration for ${lesson.topic}",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxWidth().height(200.dp).clip(RoundedCornerShape(12.dp))
                )
            }
        }

        HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp))

        Text(text = "Notes", style = MaterialTheme.typography.titleMedium)
        OutlinedTextField(
            value = state.notes,
            onValueChange = viewModel::onNotesChanged,
            label = { Text("Add your own notes for this lesson") },
            modifier = Modifier.fillMaxWidth()
        )
        Button(onClick = viewModel::saveNotes, modifier = Modifier.fillMaxWidth()) { Text("Save notes") }

        state.quiz?.let { quiz ->
            HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp))
            Text(text = "Quiz", style = MaterialTheme.typography.titleMedium)
            if (state.quizSubmitted) {
                Text(
                    text = "Score: ${state.quizScorePercent?.toInt() ?: 0}%",
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.primary
                )
            }
            quiz.questions.forEachIndexed { index, q ->
                com.biomate.app.ui.components.QuizQuestionCard(
                    index = index,
                    question = q,
                    selectedAnswer = state.quizAnswers[index],
                    submitted = state.quizSubmitted,
                    onSelect = { answer -> viewModel.selectQuizAnswer(index, answer) }
                )
            }
            if (!state.quizSubmitted) {
                Button(onClick = viewModel::submitQuiz, modifier = Modifier.fillMaxWidth()) { Text("Submit Quiz") }
            }
        }

        HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(
                onClick = viewModel::exportPdf,
                enabled = !state.isExporting,
                modifier = Modifier.weight(1f)
            ) {
                Icon(Icons.Filled.PictureAsPdf, contentDescription = null, modifier = Modifier.padding(end = 6.dp))
                Text(if (state.isExporting) "Exporting\u2026" else "Export & Share")
            }
            OutlinedButton(onClick = viewModel::deleteLesson, modifier = Modifier.weight(1f)) {
                Icon(Icons.Filled.Delete, contentDescription = null, modifier = Modifier.padding(end = 6.dp))
                Text("Delete")
            }
        }
        if (state.isExporting) CircularProgressIndicator()
    }
}
