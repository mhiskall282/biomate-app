package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.local.ClassroomEntity
import kotlinx.coroutines.launch

data class ClassroomUiState(
    val classrooms: List<ClassroomEntity> = emptyList(),
    val newClassroomName: String = "",
    val newStudentNames: String = ""
)

class ClassroomViewModel : ViewModel() {

    var uiState by mutableStateOf(ClassroomUiState())
        private set

    init {
        viewModelScope.launch {
            AppContainer.classroomRepository.observeClassrooms().collect { uiState = uiState.copy(classrooms = it) }
        }
    }

    fun onNameChanged(value: String) { uiState = uiState.copy(newClassroomName = value) }
    fun onStudentsChanged(value: String) { uiState = uiState.copy(newStudentNames = value) }

    fun createClassroom() {
        val name = uiState.newClassroomName.trim()
        if (name.isEmpty()) return
        val students = uiState.newStudentNames.split(",").map { it.trim() }.filter { it.isNotEmpty() }
        viewModelScope.launch {
            AppContainer.classroomRepository.createClassroom(name, students)
            uiState = uiState.copy(newClassroomName = "", newStudentNames = "")
        }
    }

    fun deleteClassroom(classroom: ClassroomEntity) {
        viewModelScope.launch { AppContainer.classroomRepository.deleteClassroom(classroom) }
    }
}
