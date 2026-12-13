package com.biomate.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.em
import com.biomate.app.viewmodel.ThemeMode

private val GreenPrimary = Color(0xFF4F8A62)
private val GoldAccent = Color(0xFFF9A825)

private val LightColors = lightColorScheme(
    primary = GreenPrimary,
    secondary = GoldAccent
)

private val DarkColors = darkColorScheme(
    primary = GreenPrimary,
    secondary = GoldAccent
)

// High-contrast pairing: pure black/white with a brighter gold accent,
// chosen for maximum contrast ratio (WCAG AAA where possible) rather
// than brand fidelity - - legibility wins here over palette consistency.
private val HighContrastLight = lightColorScheme(
    primary = Color.Black,
    onPrimary = Color.White,
    secondary = Color(0xFFB8860B),
    background = Color.White,
    onBackground = Color.Black,
    surface = Color.White,
    onSurface = Color.Black
)

private val HighContrastDark = darkColorScheme(
    primary = Color.White,
    onPrimary = Color.Black,
    secondary = Color(0xFFFFD54F),
    background = Color.Black,
    onBackground = Color.White,
    surface = Color.Black,
    onSurface = Color.White
)

/**
 * Builds a Typography where every font size is multiplied by [scale], and
 * (when [wideSpacing] is on) letter spacing and line height are opened up.
 * Wider spacing between letters and lines is a well-established readability
 * aid for many dyslexic readers, since it reduces visual crowding between
 * characters.
 */
private fun accessibleTypography(scale: Float, wideSpacing: Boolean): Typography {
    val base = Typography()
    fun TextStyle.adjusted(): TextStyle {
        val scaledSize = fontSize * scale
        return this.copy(
            fontSize = scaledSize,
            letterSpacing = if (wideSpacing) 0.06.em else letterSpacing,
            lineHeight = if (wideSpacing) scaledSize * 1.7 else lineHeight
        )
    }
    return base.copy(
        displayLarge = base.displayLarge.adjusted(),
        displayMedium = base.displayMedium.adjusted(),
        displaySmall = base.displaySmall.adjusted(),
        headlineLarge = base.headlineLarge.adjusted(),
        headlineMedium = base.headlineMedium.adjusted(),
        headlineSmall = base.headlineSmall.adjusted(),
        titleLarge = base.titleLarge.adjusted(),
        titleMedium = base.titleMedium.adjusted(),
        titleSmall = base.titleSmall.adjusted(),
        bodyLarge = base.bodyLarge.adjusted(),
        bodyMedium = base.bodyMedium.adjusted(),
        bodySmall = base.bodySmall.adjusted(),
        labelLarge = base.labelLarge.adjusted(),
        labelMedium = base.labelMedium.adjusted(),
        labelSmall = base.labelSmall.adjusted()
    )
}

@Composable
fun BioMateTheme(
    themeMode: ThemeMode = ThemeMode.SYSTEM,
    highContrast: Boolean = false,
    textScale: Float = 1.0f,
    dyslexiaFriendlySpacing: Boolean = false,
    content: @Composable () -> Unit
) {
    val darkTheme = when (themeMode) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }

    val colors = when {
        highContrast && darkTheme -> HighContrastDark
        highContrast -> HighContrastLight
        darkTheme -> DarkColors
        else -> LightColors
    }

    MaterialTheme(
        colorScheme = colors,
        typography = accessibleTypography(textScale, dyslexiaFriendlySpacing),
        content = content
    )
}
