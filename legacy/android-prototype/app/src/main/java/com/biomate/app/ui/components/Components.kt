package com.biomate.app.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.biomate.app.data.remote.QuizQuestion

/**
 * A consistent icon + title + subtitle (+ optional call-to-action text)
 * layout for every "nothing here yet" screen, so first-time users see a
 * clear next step instead of a blank list.
 */
@Composable
fun EmptyState(
    icon: ImageVector,
    title: String,
    subtitle: String,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(vertical = 40.dp, horizontal = 20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            modifier = Modifier.size(40.dp),
            tint = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
        )
        Text(text = title, style = MaterialTheme.typography.titleMedium)
        Text(
            text = subtitle,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
        )
    }
}

/**
 * Three pulsing dots - - shown while the AI is generating a simulation or
 * quiz, so waiting reads as "thinking" rather than a stalled progress bar.
 */
@Composable
fun TypingIndicator(modifier: Modifier = Modifier) {
    val transition = rememberInfiniteTransition(label = "typing")
    Row(modifier = modifier, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        repeat(3) { index ->
            val alpha by transition.animateFloat(
                initialValue = 0.25f,
                targetValue = 1f,
                animationSpec = infiniteRepeatable(
                    animation = tween(durationMillis = 600, delayMillis = index * 150, easing = LinearEasing),
                    repeatMode = RepeatMode.Reverse
                ),
                label = "dot$index"
            )
            Column(
                modifier = Modifier
                    .size(8.dp)
                    .background(
                        MaterialTheme.colorScheme.primary.copy(alpha = alpha),
                        shape = CircleShape
                    )
            ) {}
        }
    }
}

/**
 * Renders one quiz question, adapting to its type: selectable options for
 * mcq/true_false/matching (auto-graded once [submitted]), or a free-text
 * field for short_answer/case_study (self-checked against a model answer,
 * never auto-graded - - see the doc comment on QuizResult/autoGradableTypes
 * for why). Shared by the in-flow quiz on ChatbotScreen and the saved-quiz
 * review on LessonDetailScreen so both stay visually and behaviorally
 * identical.
 */
@Composable
fun QuizQuestionCard(
    index: Int,
    question: QuizQuestion,
    selectedAnswer: String?,
    submitted: Boolean,
    onSelect: (String) -> Unit
) {
    Column(modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp)) {
        Text(text = "${index + 1}. ${question.question}", style = MaterialTheme.typography.bodyLarge)
        Text(
            text = question.type.replace("_", " ").replaceFirstChar { it.uppercase() },
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.secondary
        )

        if (question.options != null) {
            question.options.forEach { option ->
                val isCorrect = option == question.correctAnswer
                val isPicked = option == selectedAnswer
                val color = when {
                    !submitted -> Color.Unspecified
                    isCorrect -> Color(0xFF2E7D32)
                    isPicked && !isCorrect -> Color.Red
                    else -> Color.Unspecified
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth().clickable(enabled = !submitted) { onSelect(option) }
                ) {
                    RadioButton(selected = isPicked, onClick = { if (!submitted) onSelect(option) })
                    Text(text = option, color = color)
                    if (submitted && isCorrect) {
                        Icon(
                            Icons.Filled.CheckCircle, contentDescription = "Correct answer",
                            tint = Color(0xFF2E7D32), modifier = Modifier.size(16.dp).padding(start = 4.dp)
                        )
                    }
                }
            }
        } else {
            OutlinedTextField(
                value = selectedAnswer ?: "",
                onValueChange = onSelect,
                label = { Text("Your answer (self-checked, not auto-graded)") },
                enabled = !submitted,
                modifier = Modifier.fillMaxWidth()
            )
        }

        if (submitted) {
            Text(
                text = if (question.options == null) "Model answer: ${question.correctAnswer}" else "Explanation:",
                style = MaterialTheme.typography.labelMedium,
                modifier = Modifier.padding(top = 4.dp)
            )
            Text(text = question.explanation, style = MaterialTheme.typography.bodySmall)
        }
    }
}
@Composable
fun OfflineBanner(modifier: Modifier = Modifier) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.errorContainer, RoundedCornerShape(8.dp))
            .padding(horizontal = 12.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            imageVector = Icons.Filled.CloudOff,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.onErrorContainer,
            modifier = Modifier.size(18.dp)
        )
        Text(
            text = "You're offline — showing cached results where available.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onErrorContainer
        )
    }
}

/**
 * A labeled slider used by the interactive numeric simulations
 * (Photosynthesis, Enzyme Kinetics) - - shared so both stay visually
 * consistent rather than each screen rolling its own.
 */
@Composable
fun SimSlider(label: String, value: Float, range: ClosedFloatingPointRange<Float>, onChange: (Float) -> Unit) {
    Column {
        Text(text = "$label: ${value.toInt()}", style = MaterialTheme.typography.labelMedium)
        Slider(value = value, onValueChange = onChange, valueRange = range)
    }
}
