package com.biomate.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.biomate.app.data.AppContainer
import com.biomate.app.data.local.StudentProgressEntity
import com.biomate.app.data.repository.AnalyticsRepository
import com.biomate.app.viewmodel.AccessibilityViewModel
import com.biomate.app.viewmodel.AppModeViewModel
import com.biomate.app.viewmodel.ThemeMode
import kotlin.OptIn

@Composable
private fun SettingRow(title: String, description: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth().semantics { contentDescription = "$title. $description" },
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Column(modifier = Modifier.padding(end = 12.dp)) {
            Text(text = title, style = MaterialTheme.typography.titleSmall)
            Text(text = description, style = MaterialTheme.typography.bodySmall)
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    modifier: Modifier = Modifier,
    accessibility: AccessibilityViewModel,
    appMode: AppModeViewModel
) {
    var insights by remember { mutableStateOf<AnalyticsRepository.Insights?>(null) }
    var progress by remember { mutableStateOf<List<StudentProgressEntity>>(emptyList()) }
    LaunchedEffect(Unit) {
        insights = AppContainer.analyticsRepository.getInsights()
        AppContainer.learningRepository.observeAllProgress().collect { progress = it }
    }

    Column(
        modifier = modifier.fillMaxSize().padding(20.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        Text(text = "Settings", style = MaterialTheme.typography.headlineSmall)

        Text(text = "Mode", style = MaterialTheme.typography.titleMedium)
        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
            SegmentedButton(
                selected = appMode.isTeacherMode,
                onClick = { appMode.setTeacherMode(true) },
                shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2)
            ) { Text("Teacher") }
            SegmentedButton(
                selected = !appMode.isTeacherMode,
                onClick = { appMode.setTeacherMode(false) },
                shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2)
            ) { Text("Student") }
        }
        Text(
            text = if (appMode.isTeacherMode)
                "Full authoring tools: prompting controls, Workspace, saving and exporting lessons."
            else
                "A simplified view focused on lessons, quizzes, translation, and audio.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
        )

        Text(text = "Appearance", style = MaterialTheme.typography.titleMedium)
        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
            ThemeMode.entries.forEachIndexed { i, mode ->
                SegmentedButton(
                    selected = appMode.themeMode == mode,
                    onClick = { appMode.setThemeMode(mode) },
                    shape = SegmentedButtonDefaults.itemShape(index = i, count = ThemeMode.entries.size)
                ) { Text(mode.name.lowercase().replaceFirstChar { it.uppercase() }) }
            }
        }

        HorizontalDivider()
        Text(text = "Vision", style = MaterialTheme.typography.titleMedium)
        SettingRow(
            title = "Read aloud by default",
            description = "Automatically speak generated simulations and translations using text-to-speech.",
            checked = accessibility.readAloudByDefault,
            onCheckedChange = accessibility::setReadAloudByDefault
        )
        SettingRow(
            title = "High contrast mode",
            description = "Switch to a pure black-and-white palette for maximum readability.",
            checked = accessibility.highContrastMode,
            onCheckedChange = accessibility::setHighContrastMode
        )
        Column {
            Text(text = "Text size", style = MaterialTheme.typography.titleSmall)
            Text(
                text = "${(accessibility.textScale * 100).toInt()}% of default size",
                style = MaterialTheme.typography.bodySmall
            )
            Slider(
                value = accessibility.textScale,
                onValueChange = accessibility::setTextScale,
                valueRange = 1.0f..1.6f,
                modifier = Modifier.semantics {
                    contentDescription = "Text size, currently ${(accessibility.textScale * 100).toInt()} percent"
                }
            )
        }

        HorizontalDivider()
        Text(text = "Hearing", style = MaterialTheme.typography.titleMedium)
        Text(
            text = "Every feature is text-first by design, so simulations, quizzes, and " +
                "translations are always readable on-screen \u2014 nothing depends on audio alone.",
            style = MaterialTheme.typography.bodyMedium
        )

        HorizontalDivider()
        Text(text = "Motor", style = MaterialTheme.typography.titleMedium)
        SettingRow(
            title = "Larger touch targets",
            description = "Increase button and input field size app-wide for easier tapping.",
            checked = accessibility.largerTouchTargets,
            onCheckedChange = accessibility::setLargerTouchTargets
        )
        SettingRow(
            title = "Voice input",
            description = "Show a microphone button on text fields to dictate instead of typing.",
            checked = accessibility.voiceInputEnabled,
            onCheckedChange = accessibility::setVoiceInputEnabled
        )

        HorizontalDivider()
        Text(text = "Cognitive & learning", style = MaterialTheme.typography.titleMedium)
        SettingRow(
            title = "Simplified language",
            description = "Ask the AI to generate simulations in shorter sentences and simpler vocabulary.",
            checked = accessibility.simplifiedLanguageMode,
            onCheckedChange = accessibility::setSimplifiedLanguageMode
        )
        SettingRow(
            title = "Dyslexia-friendly spacing",
            description = "Widen letter and line spacing to make text easier to track while reading.",
            checked = accessibility.dyslexiaFriendlySpacing,
            onCheckedChange = accessibility::setDyslexiaFriendlySpacing
        )

        HorizontalDivider()
        Text(text = "Learning progress", style = MaterialTheme.typography.titleMedium)
        Text(
            text = "Tracked per topic on this device \u2014 this is what the AI uses to adapt its teaching and recommendations.",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
        )
        if (progress.isEmpty()) {
            Text(text = "No topics tracked yet \u2014 complete a quiz to start building this.", style = MaterialTheme.typography.bodySmall)
        } else {
            val weakest = progress.sortedBy { it.averageScore }.take(3)
            val strongest = progress.sortedByDescending { it.averageScore }.take(3)
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Weakest: " + weakest.joinToString(", ") { "${it.topic} (${it.averageScore.toInt()}%, ${it.masteryLevel})" },
                        style = MaterialTheme.typography.bodySmall
                    )
                    Text(
                        text = "Strongest: " + strongest.joinToString(", ") { "${it.topic} (${it.averageScore.toInt()}%, ${it.masteryLevel})" },
                        style = MaterialTheme.typography.bodySmall
                    )
                    Text(
                        text = "Topics tracked: ${progress.size}   \u00b7   Secure mastery: ${progress.count { it.masteryLevel == "Secure" }}",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        }

        HorizontalDivider()
        Text(text = "Usage insights", style = MaterialTheme.typography.titleMedium)
        Text(
            text = "On this device only \u2014 not shared or combined with any other teacher's usage.",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
        )
        insights?.let { data ->
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Top topics: " + (data.topTopics.takeIf { it.isNotEmpty() }
                            ?.joinToString(", ") { "${it.label} (${it.count})" } ?: "none yet"),
                        style = MaterialTheme.typography.bodySmall
                    )
                    Text(
                        text = "Top languages: " + (data.topLanguages.takeIf { it.isNotEmpty() }
                            ?.joinToString(", ") { "${it.label} (${it.count})" } ?: "none yet"),
                        style = MaterialTheme.typography.bodySmall
                    )
                    Text(
                        text = "Lessons saved: ${data.lessonsSaved}   \u00b7   Quizzes completed: ${data.quizzesCompleted}",
                        style = MaterialTheme.typography.bodySmall
                    )
                    Text(
                        text = "Average quiz score: " + (data.averageQuizScore?.let { "${it.toInt()}%" } ?: "\u2014"),
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        }
    }
}
