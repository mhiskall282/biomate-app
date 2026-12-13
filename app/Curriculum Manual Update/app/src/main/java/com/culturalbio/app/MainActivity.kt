package com.culturalbio.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import com.culturalbio.app.navigation.AppNavigation
import com.culturalbio.app.ui.theme.CulturalBioTheme
import com.culturalbio.app.viewmodel.AccessibilityViewModel

class MainActivity : ComponentActivity() {

    // Scoped to the Activity (not per-screen) so every screen shares the
    // exact same accessibility state -- a setting changed on the
    // Accessibility tab applies everywhere else immediately.
    private val accessibilityViewModel: AccessibilityViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            CulturalBioTheme(
                highContrast = accessibilityViewModel.highContrastMode,
                textScale = accessibilityViewModel.textScale,
                dyslexiaFriendlySpacing = accessibilityViewModel.dyslexiaFriendlySpacing
            ) {
                Surface(modifier = Modifier.fillMaxSize()) {
                    AppNavigation(accessibility = accessibilityViewModel)
                }
            }
        }
    }
}
