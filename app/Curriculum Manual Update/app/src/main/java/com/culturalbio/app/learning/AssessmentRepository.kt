package com.culturalbio.app.learning

import com.culturalbio.app.data.ChatMessage
import com.culturalbio.app.data.NetworkModule
import com.culturalbio.app.data.OpenAIChatRequest
import com.google.gson.Gson
import com.google.gson.annotations.SerializedName
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private data class GeneratedAssessment(
    val questions: List<GeneratedQuestion> = emptyList()
)

private data class GeneratedQuestion(
    val concept: String,
    val difficulty: Int,
    val type: String,
    val question: String,
    val options: List<String> = emptyList(),
    @SerializedName("answer") val answer: String,
    val explanation: String
)

class AssessmentRepository {
    suspend fun generate(topic: CurriculumTopic, count: Int = 8): List<AssessmentQuestion> = withContext(Dispatchers.IO) {
        val prompt = """
            Generate exactly $count Biology assessment questions from ONLY the supplied curriculum/textbook content.
            Ghana Senior High School context. Do not introduce concepts not supported by the source.
            Return JSON only: {"questions":[{"concept":"...","difficulty":1,"type":"MCQ","question":"...","options":["..."],"answer":"...","explanation":"..."}]}
            Difficulty 1=Recall, 2=Understanding, 3=Application, 4=Analysis, 5=Evaluation/advanced reasoning.
            Mix objective and short-answer questions. For short-answer questions use type SHORT and options [].
            Source title: ${topic.title}
            Source content:
            ${topic.content.take(12000)}
        """.trimIndent()
        val response = NetworkModule.openAIService.getChatCompletion(
            NetworkModule.openAIAuthHeader(),
            OpenAIChatRequest(
                temperature = 0.2,
                messages = listOf(
                    ChatMessage("system", "You are a strict curriculum-grounded assessment generator. Output valid JSON only."),
                    ChatMessage("user", prompt)
                )
            )
        )
        val raw = response.choices.firstOrNull()?.message?.content.orEmpty()
            .replace("```json", "", ignoreCase = true)
            .replace("```", "")
            .trim()
        val parsed = Gson().fromJson(raw, GeneratedAssessment::class.java)
        parsed.questions.mapIndexed { index, q ->
            AssessmentQuestion(
                id = "${topic.id}-ai-$index",
                topicId = topic.id,
                concept = q.concept,
                difficulty = q.difficulty.coerceIn(1, 5),
                type = q.type,
                question = q.question,
                options = q.options,
                answer = q.answer,
                explanation = q.explanation
            )
        }
    }

    fun fallback(topic: CurriculumTopic): List<AssessmentQuestion> = listOf(
        AssessmentQuestion("${topic.id}-f1", topic.id, topic.title, 1, "MCQ", "Which statement best matches the focus of this topic?", listOf("The topic's stated biological processes and applications", "A concept unrelated to the topic", "Only mathematics", "Only laboratory safety"), "The topic's stated biological processes and applications", "The question is grounded in the stated focal area."),
        AssessmentQuestion("${topic.id}-f2", topic.id, topic.title, 2, "SHORT", "Explain one biological idea you learned from this topic.", emptyList(), "", "A valid answer should accurately explain a source-supported idea from the topic.")
    )
}
