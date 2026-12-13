package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel

enum class ThemeMode { SYSTEM, LIGHT, DARK }

/**
 * Shared, app-wide state for the two things that change what the WHOLE
 * app looks like / offers, rather than one screen: Teacher vs. Student
 * mode, and the dark-mode override. Kept separate from
 * AccessibilityViewModel since these aren't accessibility settings - -
 * grouping by "what changes the whole app" rather than "everything that's
 * a toggle" keeps each ViewModel's responsibility clear.
 */
class AppModeViewModel : ViewModel() {

    private var _isTeacherMode by mutableStateOf(false)
    val isTeacherMode: Boolean get() = _isTeacherMode
    private var _authenticated by mutableStateOf(false)
    val authenticated: Boolean get() = _authenticated

    private var _themeMode by mutableStateOf(ThemeMode.SYSTEM)
    val themeMode: ThemeMode get() = _themeMode

    fun setTeacherMode(value: Boolean) { _isTeacherMode = value }
    fun login(teacher: Boolean) { _isTeacherMode = teacher; _authenticated = true }
    fun logout() { _authenticated = false }
    fun setThemeMode(value: ThemeMode) { _themeMode = value }
}
