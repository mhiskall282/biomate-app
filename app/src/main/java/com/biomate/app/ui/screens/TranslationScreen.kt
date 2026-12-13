package com.biomate.app.ui.screens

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
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.biomate.app.util.TextToSpeechHelper
import com.biomate.app.util.rememberVoiceInputLauncher
import com.biomate.app.viewmodel.AccessibilityViewModel
import com.biomate.app.viewmodel.TranslationViewModel
import com.biomate.app.viewmodel.supportedLanguages

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TranslationScreen(
    modifier: Modifier = Modifier,
    accessibility: AccessibilityViewModel,
    viewModel: TranslationViewModel = viewModel()
) {
    val state = viewModel.uiState
    var expanded by remember { mutableStateOf(false) }
    val context = LocalContext.current
    val tts = remember { TextToSpeechHelper(context) }

    DisposableEffect(Unit) { onDispose { tts.shutdown() } }

    LaunchedEffect(state.translated) {
        if (accessibility.readAloudByDefault) {
            // NOTE: Android's system TTS reads this with an English voice's
            // best-effort pronunciation - - see TextToSpeechHelper for the
            // plan to route this through a local-language TTS engine
            // instead once Khaya AI exposes one.
            state.translated?.let { tts.speak(it) }
        }
    }

    val touchTargetHeight = if (accessibility.largerTouchTargets) 64.dp else 48.dp
    val sourceVoiceInput = rememberVoiceInputLauncher { viewModel.onSourceTextChanged(it) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(20.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(text = "Local Language Translation", style = MaterialTheme.typography.headlineSmall)

        Row(verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = state.sourceText,
                onValueChange = viewModel::onSourceTextChanged,
                label = { Text("Text to translate (English)") },
                modifier = Modifier.weight(1f)
            )
            if (accessibility.voiceInputEnabled) {
                IconButton(
                    onClick = sourceVoiceInput,
                    modifier = Modifier.height(touchTargetHeight)
                        .semantics { contentDescription = "Dictate text to translate by voice" }
                ) { Icon(Icons.Filled.Mic, contentDescription = null) }
            }
        }

        ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = it }) {
            OutlinedTextField(
                value = state.selectedLanguage.label,
                onValueChange = {},
                readOnly = true,
                label = { Text("Target language") },
                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) },
                modifier = Modifier.menuAnchor().fillMaxWidth()
            )
            ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                supportedLanguages.forEach { language ->
                    DropdownMenuItem(
                        text = { Text(language.label) },
                        onClick = { viewModel.onLanguageSelected(language); expanded = false }
                    )
                }
            }
        }

        Button(
            onClick = viewModel::translate,
            enabled = !state.isLoading,
            modifier = Modifier.fillMaxWidth().height(touchTargetHeight)
        ) { Text(if (state.isLoading) "Translating..." else "Translate") }

        if (state.isLoading) CircularProgressIndicator()
        state.error?.let { Text(text = it, color = Color.Red) }

        state.translated?.let { translated ->
            if (state.translatedFromCache) {
                Text(
                    text = "Showing a cached result (you're offline).",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.secondary
                )
            }
            Row(verticalAlignment = Alignment.Top) {
                Text(
                    text = translated,
                    style = MaterialTheme.typography.bodyLarge,
                    modifier = Modifier.weight(1f).padding(top = 8.dp)
                )
                IconButton(
                    onClick = { tts.speak(translated) },
                    modifier = Modifier.semantics { contentDescription = "Read the translated text aloud" }
                ) { Icon(Icons.Filled.VolumeUp, contentDescription = null) }
                if (state.translationId != null) {
                    IconButton(
                        onClick = viewModel::toggleFavorite,
                        modifier = Modifier.semantics {
                            contentDescription = if (state.isFavorite) "Remove from favorites" else "Add to favorites"
                        }
                    ) {
                        Icon(
                            if (state.isFavorite) Icons.Filled.Bookmark else Icons.Filled.BookmarkBorder,
                            contentDescription = null
                        )
                    }
                }
            }
        }
    }
}
