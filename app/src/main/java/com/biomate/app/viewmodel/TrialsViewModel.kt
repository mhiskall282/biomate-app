package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.local.SimulationTrialEntity
import kotlinx.coroutines.launch

data class TrialsUiState(
    val trials: List<SimulationTrialEntity> = emptyList(),
    val isExporting: Boolean = false,
    val exportEvent: ExportEvent? = null // reused from LessonDetailViewModel.kt - - same package, same purpose
)

class TrialsViewModel : ViewModel() {

    var uiState by mutableStateOf(TrialsUiState())
        private set

    init {
        viewModelScope.launch {
            AppContainer.simulationTrialRepository.observeAll().collect { list ->
                uiState = uiState.copy(trials = list)
            }
        }
    }

    fun deleteTrial(trial: SimulationTrialEntity) {
        viewModelScope.launch { AppContainer.simulationTrialRepository.deleteTrial(trial) }
    }

    fun exportToPdf() {
        if (uiState.trials.isEmpty()) return
        uiState = uiState.copy(isExporting = true)
        viewModelScope.launch {
            val file = AppContainer.simulationTrialRepository.exportTrialsToPdf(uiState.trials)
            uiState = uiState.copy(isExporting = false, exportEvent = ExportEvent(file))
        }
    }
}
