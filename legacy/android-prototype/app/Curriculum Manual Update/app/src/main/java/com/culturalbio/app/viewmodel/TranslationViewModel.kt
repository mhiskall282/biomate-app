package com.culturalbio.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.culturalbio.app.data.KhayaTranslateRequest
import com.culturalbio.app.data.NetworkModule
import kotlinx.coroutines.launch

data class Language(val code: String, val label: String)

val supportedLanguages = listOf(
    Language("tw", "Twi"),
    Language("ee", "Ewe"),
    Language("ga", "Ga"),
    Language("dag", "Dagbani"),
    Language("gaa", "Frafra")
)

data class TranslationUiState(
    val sourceText: String = "",
    val selectedLanguage: Language = supportedLanguages.first(),
    val isLoading: Boolean = false,
    val translated: String? = null,
    val error: String? = null
)

class TranslationViewModel : ViewModel() {

    var uiState by mutableStateOf(TranslationUiState())
        private set

    fun onSourceTextChanged(value: String) {
        uiState = uiState.copy(sourceText = value)
    }

    fun onLanguageSelected(language: Language) {
        uiState = uiState.copy(selectedLanguage = language)
    }

    fun translate() {
        val text = uiState.sourceText.trim()
        if (text.isEmpty()) {
            uiState = uiState.copy(error = "Enter some text to translate first.")
            return
        }

        uiState = uiState.copy(isLoading = true, error = null, translated = null)

        viewModelScope.launch {
            try {
                val result = NetworkModule.khayaService.translate(
                    apiKey = NetworkModule.khayaApiKey(),
                    request = KhayaTranslateRequest(
                        `in` = text,
                        lang = "en-${uiState.selectedLanguage.code}"
                    )
                )
                uiState = uiState.copy(isLoading = false, translated = result)
            } catch (e: Exception) {
                uiState = uiState.copy(
                    isLoading = false,
                    error = "Translation failed: ${e.message}"
                )
            }
        }
    }
}
