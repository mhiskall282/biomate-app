package com.culturalbio.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel

/**
 * Central accessibility state, shared across every screen. Kept in one
 * ViewModel (rather than scattered per-screen flags) so a setting changed
 * here — e.g. text scale, or simplified language — is respected
 * everywhere immediately.
 *
 * NOTE: this is in-memory only for now (resets when the app process dies).
 * For a real release, persist these via Jetpack DataStore so preferences
 * survive app restarts — flagged in the README as a next step.
 */
class AccessibilityViewModel : ViewModel() {

    // --- Visual impairment ---
    var readAloudByDefault by mutableStateOf(false)
        private set
    var highContrastMode by mutableStateOf(false)
        private set

    // --- Cognitive / learning differences ---
    var textScale by mutableStateOf(1.0f) // 1.0 = 100%, up to 1.6 = 160%
        private set
    var simplifiedLanguageMode by mutableStateOf(false)
        private set
    var dyslexiaFriendlySpacing by mutableStateOf(false)
        private set

    // --- Motor impairment ---
    var largerTouchTargets by mutableStateOf(false)
        private set
    var voiceInputEnabled by mutableStateOf(true) // on by default, always available
        private set

    fun setReadAloudByDefault(value: Boolean) { readAloudByDefault = value }
    fun setHighContrastMode(value: Boolean) { highContrastMode = value }
    fun setTextScale(value: Float) { textScale = value.coerceIn(1.0f, 1.6f) }
    fun setSimplifiedLanguageMode(value: Boolean) { simplifiedLanguageMode = value }
    fun setDyslexiaFriendlySpacing(value: Boolean) { dyslexiaFriendlySpacing = value }
    fun setLargerTouchTargets(value: Boolean) { largerTouchTargets = value }
    fun setVoiceInputEnabled(value: Boolean) { voiceInputEnabled = value }
}
