package com.culturalbio.app.ui.screens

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
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.culturalbio.app.util.TextToSpeechHelper
import com.culturalbio.app.util.rememberVoiceInputLauncher
import com.culturalbio.app.viewmodel.AccessibilityViewModel
import com.culturalbio.app.viewmodel.TranslationViewModel
import com.culturalbio.app.viewmodel.supportedLanguages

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

    DisposableEffect(Unit) {
        onDispose { tts.shutdown() }
    }

    LaunchedEffect(state.translated) {
        if (accessibility.readAloudByDefault) {
            // NOTE: Android's system TTS will read this with an English
            // voice's best-effort pronunciation -- see TextToSpeechHelper
            // for the plan to route this through a local-language TTS
            // engine instead once available via Khaya AI.
            state.translated?.let { tts.speak(it) }
        }
    }

    val touchTargetHeight = if (accessibility.largerTouchTargets) 64.dp else 48.dp

    val sourceVoiceInput = rememberVoiceInputLauncher { spoken ->
        viewModel.onSourceTextChanged(spoken)
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(20.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = "Local Language Translation",
            style = MaterialTheme.typography.headlineSmall
        )

        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            OutlinedTextField(
                value = state.sourceText,
                onValueChange = viewModel::onSourceTextChanged,
                label = { Text("Text to translate (English)") },
                modifier = Modifier.weight(1f)
            )
            if (accessibility.voiceInputEnabled) {
                IconButton(
                    onClick = sourceVoiceInput,
                    modifier = Modifier
                        .height(touchTargetHeight)
                        .semantics { contentDescription = "Dictate text to translate by voice" }
                ) {
                    Icon(Icons.Filled.Mic, contentDescription = null)
                }
            }
        }

        ExposedDropdownMenuBox(
            expanded = expanded,
            onExpandedChange = { expanded = it }
        ) {
            OutlinedTextField(
                value = state.selectedLanguage.label,
                onValueChange = {},
                readOnly = true,
                label = { Text("Target language") },
                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) },
                modifier = Modifier
                    .menuAnchor()
                    .fillMaxWidth()
            )
            androidx.compose.material3.ExposedDropdownMenu(
                expanded = expanded,
                onDismissRequest = { expanded = false }
            ) {
                supportedLanguages.forEach { language ->
                    DropdownMenuItem(
                        text = { Text(language.label) },
                        onClick = {
                            viewModel.onLanguageSelected(language)
                            expanded = false
                        }
                    )
                }
            }
        }

        Button(
            onClick = viewModel::translate,
            enabled = !state.isLoading,
            modifier = Modifier
                .fillMaxWidth()
                .height(touchTargetHeight)
        ) {
            Text(if (state.isLoading) "Translating..." else "Translate")
        }

        if (state.isLoading) {
            CircularProgressIndicator()
        }

        state.error?.let {
            Text(text = it, color = Color.Red)
        }

        state.translated?.let { translated ->
            Row(verticalAlignment = androidx.compose.ui.Alignment.Top) {
                Text(
                    text = translated,
                    style = MaterialTheme.typography.bodyLarge,
                    modifier = Modifier
                        .weight(1f)
                        .padding(top = 8.dp)
                )
                IconButton(
                    onClick = { tts.speak(translated) },
                    modifier = Modifier.semantics {
                        contentDescription = "Read the translated text aloud"
                    }
                ) {
                    Icon(Icons.Filled.VolumeUp, contentDescription = null)
                }
            }
        }
    }
}
