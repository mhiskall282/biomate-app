package com.culturalbio.app.util

import android.app.Activity
import android.content.Intent
import android.speech.RecognizerIntent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import java.util.Locale

/**
 * Launches Android's built-in speech-recognition UI (the same one behind
 * the mic icon in Google's own text fields) and returns the recognized
 * text via [onResult]. No RECORD_AUDIO permission needs to be declared
 * for this approach — it delegates to the Google app / system
 * recognizer, which handles its own permission.
 *
 * On devices without any speech recognizer installed, launching this
 * silently no-ops; callers should still offer manual typing as the
 * primary path (never gate a field behind voice-only input).
 */
@Composable
fun rememberVoiceInputLauncher(
    onResult: (String) -> Unit
): () -> Unit {
    val launcher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val text = result.data
                ?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
                ?.firstOrNull()
            if (!text.isNullOrBlank()) onResult(text)
        }
    }

    return {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(
                RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
            )
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.US)
            putExtra(RecognizerIntent.EXTRA_PROMPT, "Speak now…")
        }
        runCatching { launcher.launch(intent) }
    }
}
