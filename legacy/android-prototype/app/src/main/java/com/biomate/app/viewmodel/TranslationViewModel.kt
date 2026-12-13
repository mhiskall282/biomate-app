package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.repository.TranslationParams
import com.biomate.app.data.repository.TranslationResult
import kotlinx.coroutines.flow.collectLatest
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
    val translatedFromCache: Boolean = false,
    val translationId: Long? = null,
    val isFavorite: Boolean = false,
    val queued: Boolean = false,
    val error: String? = null
)

class TranslationViewModel : ViewModel() {

    var uiState by mutableStateOf(TranslationUiState())
        private set

    private var favoriteObserverJob: kotlinx.coroutines.Job? = null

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

        uiState = uiState.copy(
            isLoading = true, error = null, translated = null,
            translatedFromCache = false, queued = false, translationId = null, isFavorite = false
        )
        favoriteObserverJob?.cancel()

        val params = TranslationParams(
            sourceText = text,
            targetLanguageCode = uiState.selectedLanguage.code,
            targetLanguageLabel = uiState.selectedLanguage.label
        )

        viewModelScope.launch {
            when (val result = AppContainer.translationRepository.translate(params)) {
                is TranslationResult.Success -> {
                    uiState = uiState.copy(
                        isLoading = false, translated = result.text, translatedFromCache = result.fromCache,
                        translationId = result.translationId
                    )
                    result.translationId?.let { id ->
                        favoriteObserverJob = viewModelScope.launch {
                            AppContainer.workspaceRepository.observeIsFavorite("translation", id).collectLatest { fav ->
                                uiState = uiState.copy(isFavorite = fav)
                            }
                        }
                    }
                }
                is TranslationResult.Queued -> uiState = uiState.copy(
                    isLoading = false, queued = true,
                    error = "You're offline and nothing matching is cached yet. This will translate automatically once you're back online."
                )
                is TranslationResult.Error -> uiState = uiState.copy(isLoading = false, error = result.message)
            }
        }
    }

    fun toggleFavorite() {
        val id = uiState.translationId ?: return
        val label = "${uiState.sourceText.take(40)} -> ${uiState.selectedLanguage.label}"
        viewModelScope.launch {
            AppContainer.workspaceRepository.setFavorite("translation", id, label, !uiState.isFavorite)
        }
    }
}
