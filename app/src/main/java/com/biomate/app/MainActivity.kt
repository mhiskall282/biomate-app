package com.biomate.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import com.biomate.app.navigation.AppNavigation
import com.biomate.app.ui.screens.SplashScreen
import com.biomate.app.ui.theme.BioMateTheme
import com.biomate.app.viewmodel.AccessibilityViewModel
import com.biomate.app.viewmodel.AppModeViewModel
import kotlinx.coroutines.delay

class MainActivity : ComponentActivity() {
    private val accessibilityViewModel: AccessibilityViewModel by viewModels()
    private val appModeViewModel: AppModeViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            BioMateTheme(
                themeMode = appModeViewModel.themeMode,
                highContrast = accessibilityViewModel.highContrastMode,
                textScale = accessibilityViewModel.textScale,
                dyslexiaFriendlySpacing = accessibilityViewModel.dyslexiaFriendlySpacing
            ) {
                Surface(modifier = Modifier.fillMaxSize()) {
                    var showSplash by remember { mutableStateOf(true) }
                    LaunchedEffect(Unit) { delay(1500); showSplash = false }
                    if (showSplash) SplashScreen()
                    else AppNavigation(accessibility = accessibilityViewModel, appMode = appModeViewModel)
                }
            }
        }
    }
}
