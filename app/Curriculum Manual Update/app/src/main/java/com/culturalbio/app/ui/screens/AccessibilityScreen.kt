package com.culturalbio.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.culturalbio.app.viewmodel.AccessibilityViewModel

@Composable
private fun SettingRow(
    title: String,
    description: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .semantics { contentDescription = "$title. $description" },
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Column(modifier = Modifier.padding(end = 12.dp)) {
            Text(text = title, style = MaterialTheme.typography.titleSmall)
            Text(text = description, style = MaterialTheme.typography.bodySmall)
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}

@Composable
fun AccessibilityScreen(
    modifier: Modifier = Modifier,
    viewModel: AccessibilityViewModel
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(20.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        Text(
            text = "Accessibility",
            style = MaterialTheme.typography.headlineSmall
        )
        Text(
            text = "These settings apply across the whole app immediately.",
            style = MaterialTheme.typography.bodyMedium
        )

        HorizontalDivider()
        Text(text = "Vision", style = MaterialTheme.typography.titleMedium)

        SettingRow(
            title = "Read aloud by default",
            description = "Automatically speak generated simulations and translations using text-to-speech.",
            checked = viewModel.readAloudByDefault,
            onCheckedChange = viewModel::setReadAloudByDefault
        )

        SettingRow(
            title = "High contrast mode",
            description = "Switch to a pure black-and-white palette for maximum readability.",
            checked = viewModel.highContrastMode,
            onCheckedChange = viewModel::setHighContrastMode
        )

        Column {
            Text(text = "Text size", style = MaterialTheme.typography.titleSmall)
            Text(
                text = "${(viewModel.textScale * 100).toInt()}% of default size",
                style = MaterialTheme.typography.bodySmall
            )
            Slider(
                value = viewModel.textScale,
                onValueChange = viewModel::setTextScale,
                valueRange = 1.0f..1.6f,
                modifier = Modifier.semantics {
                    contentDescription = "Text size, currently ${(viewModel.textScale * 100).toInt()} percent"
                }
            )
        }

        HorizontalDivider()
        Text(text = "Hearing", style = MaterialTheme.typography.titleMedium)
        Text(
            text = "All generated content is text-first by design, so simulations and " +
                "translations are always readable on-screen — nothing depends on audio " +
                "alone. Read-aloud (above) is optional, not required to use any feature.",
            style = MaterialTheme.typography.bodyMedium
        )

        HorizontalDivider()
        Text(text = "Motor", style = MaterialTheme.typography.titleMedium)

        SettingRow(
            title = "Larger touch targets",
            description = "Increase button and input field size app-wide for easier tapping.",
            checked = viewModel.largerTouchTargets,
            onCheckedChange = viewModel::setLargerTouchTargets
        )

        SettingRow(
            title = "Voice input",
            description = "Show a microphone button on text fields to dictate instead of typing.",
            checked = viewModel.voiceInputEnabled,
            onCheckedChange = viewModel::setVoiceInputEnabled
        )

        HorizontalDivider()
        Text(text = "Cognitive & learning", style = MaterialTheme.typography.titleMedium)

        SettingRow(
            title = "Simplified language",
            description = "Ask the AI to generate simulations in shorter sentences and simpler vocabulary.",
            checked = viewModel.simplifiedLanguageMode,
            onCheckedChange = viewModel::setSimplifiedLanguageMode
        )

        SettingRow(
            title = "Dyslexia-friendly spacing",
            description = "Widen letter and line spacing to make text easier to track while reading.",
            checked = viewModel.dyslexiaFriendlySpacing,
            onCheckedChange = viewModel::setDyslexiaFriendlySpacing
        )
    }
}
