package com.biomate.app.viewmodel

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
    private var _readAloudByDefault by mutableStateOf(false)
    val readAloudByDefault: Boolean get() = _readAloudByDefault

    private var _highContrastMode by mutableStateOf(false)
    val highContrastMode: Boolean get() = _highContrastMode

    // --- Cognitive / learning differences ---
    private var _textScale by mutableStateOf(1.0f) // 1.0 = 100%, up to 1.6 = 160%
    val textScale: Float get() = _textScale

    private var _simplifiedLanguageMode by mutableStateOf(false)
    val simplifiedLanguageMode: Boolean get() = _simplifiedLanguageMode

    private var _dyslexiaFriendlySpacing by mutableStateOf(false)
    val dyslexiaFriendlySpacing: Boolean get() = _dyslexiaFriendlySpacing

    // --- Motor impairment ---
    private var _largerTouchTargets by mutableStateOf(false)
    val largerTouchTargets: Boolean get() = _largerTouchTargets

    private var _voiceInputEnabled by mutableStateOf(true) // on by default, always available
    val voiceInputEnabled: Boolean get() = _voiceInputEnabled

    fun setReadAloudByDefault(value: Boolean) { _readAloudByDefault = value }
    fun setHighContrastMode(value: Boolean) { _highContrastMode = value }
    fun setTextScale(value: Float) { _textScale = value.coerceIn(1.0f, 1.6f) }
    fun setSimplifiedLanguageMode(value: Boolean) { _simplifiedLanguageMode = value }
    fun setDyslexiaFriendlySpacing(value: Boolean) { _dyslexiaFriendlySpacing = value }
    fun setLargerTouchTargets(value: Boolean) { _largerTouchTargets = value }
    fun setVoiceInputEnabled(value: Boolean) { _voiceInputEnabled = value }
}
