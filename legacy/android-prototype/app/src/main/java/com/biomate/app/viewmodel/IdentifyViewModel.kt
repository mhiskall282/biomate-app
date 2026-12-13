package com.biomate.app.viewmodel

import android.graphics.Bitmap
import android.util.Base64
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.local.SpecimenEntity
import com.biomate.app.data.remote.SpecimenIdentification
import com.biomate.app.data.repository.IdentifyResult
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream

data class IdentifyUiState(
    val bitmap: Bitmap? = null,
    val isLoading: Boolean = false,
    val result: SpecimenIdentification? = null,
    val error: String? = null,
    val recent: List<SpecimenEntity> = emptyList()
)

class IdentifyViewModel : ViewModel() {

    var uiState by mutableStateOf(IdentifyUiState())
        private set

    init {
        viewModelScope.launch {
            AppContainer.specimenRepository.observeRecent(5).collect { list ->
                uiState = uiState.copy(recent = list)
            }
        }
    }

    fun onImageSelected(bitmap: Bitmap) {
        uiState = uiState.copy(bitmap = bitmap, result = null, error = null)
    }

    fun identify() {
        val bitmap = uiState.bitmap ?: return
        uiState = uiState.copy(isLoading = true, error = null, result = null)
        viewModelScope.launch {
            val base64 = withContext(Dispatchers.Default) {
                val stream = ByteArrayOutputStream()
                bitmap.compress(Bitmap.CompressFormat.JPEG, 80, stream)
                Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP)
            }
            // Use the unified BioMate AI Service for identification
            when (val result = AppContainer.aiService.identifySpecimen(base64)) {
                is IdentifyResult.Success -> {
                    uiState = uiState.copy(isLoading = false, result = result.identification)
                    AppContainer.specimenRepository.save(result.identification)
                }
                is IdentifyResult.Error -> uiState = uiState.copy(isLoading = false, error = result.message)
            }
        }
    }
}
