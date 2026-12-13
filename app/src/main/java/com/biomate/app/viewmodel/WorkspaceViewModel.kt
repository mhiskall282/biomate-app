package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.local.LessonEntity
import kotlinx.coroutines.launch

data class WorkspaceUiState(
    val searchQuery: String = "",
    val lessons: List<LessonEntity> = emptyList()
)

/** Backs the Workspace tab's saved-lessons list and topic search/filter. */
class WorkspaceViewModel : ViewModel() {

    var uiState by mutableStateOf(WorkspaceUiState())
        private set

    init {
        viewModelScope.launch {
            AppContainer.workspaceRepository.observeLessons().collect { list ->
                uiState = uiState.copy(lessons = list)
            }
        }
    }

    fun onSearchQueryChanged(value: String) { uiState = uiState.copy(searchQuery = value) }

    fun deleteLesson(lesson: LessonEntity) {
        viewModelScope.launch { AppContainer.workspaceRepository.deleteLesson(lesson) }
    }
}
