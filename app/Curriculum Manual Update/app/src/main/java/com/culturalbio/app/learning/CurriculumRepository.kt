package com.culturalbio.app.learning

import android.content.Context
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

class CurriculumRepository(private val context: Context) {
    fun topics(): List<CurriculumTopic> {
        val json = context.assets.open("curriculum_topics.json").bufferedReader().use { it.readText() }
        val type = object : TypeToken<List<CurriculumTopic>>() {}.type
        return Gson().fromJson(json, type)
    }

    fun topic(topicId: String): CurriculumTopic? = topics().firstOrNull { it.id == topicId }

    fun sections(topic: CurriculumTopic): List<ContentSection> {
        val raw = topic.content.trim()
        val chunks = raw.split(Regex("(?i)\\b(KEY IDEAS|KEY CONCEPTS|INTRODUCTION|ACTIVITY|ACTIVITIES|SUMMARY|APPLICATION)\\b"))
            .map { it.trim() }
            .filter { it.length > 80 }
        if (chunks.size < 2) {
            return listOf(
                ContentSection("Source content", raw),
                ContentSection("Explore", "Use the explanation above to identify the biological process, evidence, application and questions that arise from the topic.")
            )
        }
        return chunks.take(6).mapIndexed { index, text ->
            ContentSection(if (index == 0) "Introduction & source content" else "Learning section ${index + 1}", text)
        }
    }
}
