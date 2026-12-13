package com.biomate.app.ui.screens

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.unit.dp

@Composable
fun SplashScreen() {
    val transition = rememberInfiniteTransition(label = "dna")
    val phase = transition.animateFloat(0f, 1f, infiniteRepeatable(tween(1600, easing = LinearEasing), RepeatMode.Reverse), label = "phase")
    val primaryColor = MaterialTheme.colorScheme.primary
    val secondaryColor = MaterialTheme.colorScheme.primary.copy(alpha=0.55f)
    val lineColor = MaterialTheme.colorScheme.primary.copy(alpha=0.35f)

    Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Canvas(Modifier.size(130.dp)) {
            val h = size.height
            val w = size.width
            val points = 9
            for (i in 0 until points) {
                val y = h * i / (points - 1)
                val x1 = w * 0.28f + kotlin.math.sin(i * 0.75f + phase.value * 3.14f) * w * 0.14f
                val x2 = w * 0.72f - kotlin.math.sin(i * 0.75f + phase.value * 3.14f) * w * 0.14f
                drawCircle(primaryColor, 6f, Offset(x1,y))
                drawCircle(secondaryColor, 6f, Offset(x2,y))
                drawLine(lineColor, Offset(x1,y), Offset(x2,y), 3f, StrokeCap.Round)
            }
        }
        Text("BioMate", style = MaterialTheme.typography.displaySmall, color = MaterialTheme.colorScheme.primary)
        Text("AI-Powered Biology Learning", style = MaterialTheme.typography.bodyLarge)
    }
}
