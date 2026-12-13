package com.biomate.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.biomate.app.data.AppContainer
import kotlinx.coroutines.launch

private data class Stage(val name: String, val description: String)

private val correctOrder = listOf(
    Stage("Interphase", "The cell grows and copies its DNA before division begins."),
    Stage("Prophase", "Chromosomes condense and become visible; the nuclear membrane breaks down."),
    Stage("Metaphase", "Chromosomes line up along the middle (equator) of the cell."),
    Stage("Anaphase", "Sister chromatids are pulled apart to opposite ends of the cell."),
    Stage("Telophase", "Two new nuclear membranes form around each set of chromosomes.")
)

/**
 * A tap-to-reorder activity rather than true drag-and-drop: move-up/
 * move-down buttons on each stage card. This is a deliberate
 * simplification - - hand-rolled Compose drag-gesture handling is more
 * fragile to get right in one pass than this, and it teaches the exact
 * same sequencing concept the drag version would.
 */
@Composable
fun MitosisSimScreen(modifier: Modifier = Modifier) {
    var stages by remember { mutableStateOf(correctOrder.shuffled()) }
    var checked by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    fun move(index: Int, delta: Int) {
        if (checked) return
        val target = index + delta
        if (target < 0 || target >= stages.size) return
        stages = stages.toMutableList().apply {
            val tmp = this[index]; this[index] = this[target]; this[target] = tmp
        }
    }

    Column(
        modifier = modifier.fillMaxSize().padding(20.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text(text = "Mitosis: Put the Stages in Order", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "Use the arrows to reorder the stages, then check your answer.",
            style = MaterialTheme.typography.bodyMedium
        )

        stages.forEachIndexed { index, stage ->
            val isCorrect = checked && stages[index] == correctOrder[index]
            val isWrong = checked && stages[index] != correctOrder[index]
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = androidx.compose.material3.CardDefaults.cardColors(
                    containerColor = when {
                        isCorrect -> Color(0xFFE8F5E9)
                        isWrong -> Color(0xFFFDECEA)
                        else -> MaterialTheme.colorScheme.surface
                    }
                )
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth().padding(10.dp)
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(text = "${index + 1}. ${stage.name}", style = MaterialTheme.typography.titleSmall)
                        Text(text = stage.description, style = MaterialTheme.typography.bodySmall)
                        if (isWrong) {
                            Text(
                                text = "Correct position: ${correctOrder.indexOf(stage) + 1}",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFFC62828)
                            )
                        }
                    }
                    if (!checked) {
                        Column {
                            IconButton(onClick = { move(index, -1) }) { Icon(Icons.Filled.KeyboardArrowUp, contentDescription = "Move up") }
                            IconButton(onClick = { move(index, 1) }) { Icon(Icons.Filled.KeyboardArrowDown, contentDescription = "Move down") }
                        }
                    }
                }
            }
        }

        if (!checked) {
            Button(
                onClick = {
                    checked = true
                    val allCorrect = stages == correctOrder
                    scope.launch {
                        AppContainer.gamificationRepository.recordSimulationCompleted(allCorrect)
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) { Text("Check order") }
        } else {
            val allCorrect = stages == correctOrder
            Text(
                text = if (allCorrect) "All correct! Interphase \u2192 Prophase \u2192 Metaphase \u2192 Anaphase \u2192 Telophase."
                    else "Not quite - - check the correct positions marked above.",
                style = MaterialTheme.typography.titleSmall,
                color = if (allCorrect) Color(0xFF2E7D32) else Color(0xFFC62828)
            )
            Button(
                onClick = { stages = correctOrder.shuffled(); checked = false },
                modifier = Modifier.fillMaxWidth()
            ) { Text("Try again") }
        }
    }
}
