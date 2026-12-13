package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.repository.BioMateAIContext
import com.biomate.app.data.repository.UnifiedTutorResult
import kotlinx.coroutines.launch

data class GeneralTutorState(val loading:Boolean=false,val answer:String?=null,val error:String?=null)

/**
 * ViewModel for the general "Ask BioMate" tutor screen.
 * Refactored to use the unified BioMateAIService.
 */
class GeneralTutorViewModel: ViewModel(){
    var state by mutableStateOf(GeneralTutorState()); private set

    fun ask(topic:String, question:String){
        if(question.isBlank()) return
        state=GeneralTutorState(loading=true)
        viewModelScope.launch{
            val context = BioMateAIContext(
                role = "tutor",
                topic = topic.ifBlank { "Biology" },
                question = question
            )

            when (val r = AppContainer.aiService.askTutor(context)) {
                is UnifiedTutorResult.Success -> state = GeneralTutorState(answer = r.response.answer)
                is UnifiedTutorResult.Error -> state = GeneralTutorState(error = r.message)
            }
        }
    }
}
