package com.biomate.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.biomate.app.viewmodel.GeneralTutorViewModel

@Composable
fun TutorScreen(initialTopic:String="", modifier:Modifier=Modifier, viewModel:GeneralTutorViewModel=viewModel()){
    var topic by remember{mutableStateOf(initialTopic)}; var question by remember{mutableStateOf("")}; val state=viewModel.state
    Column(modifier.padding(20.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
        Text("Ask BioMate",style=MaterialTheme.typography.headlineSmall)
        Text("A curriculum-grounded Biology tutor for enquiry, clarification and application.",style=MaterialTheme.typography.bodyMedium)
        TextField(topic,{topic=it},label={Text("Topic (optional)")},modifier=Modifier.fillMaxWidth())
        state.answer?.let{Card(Modifier.fillMaxWidth()){Text(it,Modifier.padding(16.dp))}}
        if(state.loading) LinearProgressIndicator(Modifier.fillMaxWidth())
        TextField(question,{question=it},label={Text("Ask your Biology question")},modifier=Modifier.fillMaxWidth())
        Button(onClick={viewModel.ask(topic,question);question=""},enabled=question.isNotBlank()&&!state.loading,modifier=Modifier.fillMaxWidth()){Text("Ask BioMate")}
        state.error?.let{Text(it,color=MaterialTheme.colorScheme.error)}
    }
}
