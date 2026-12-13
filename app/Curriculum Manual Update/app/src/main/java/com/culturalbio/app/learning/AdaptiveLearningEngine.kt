package com.culturalbio.app.learning

object AdaptiveLearningEngine {
    fun mastery(correct: Int, total: Int): Int = if (total == 0) 0 else ((correct * 100f) / total).toInt()

    fun nextDifficulty(current: Int, mastery: Int): Int = when {
        mastery >= 85 -> minOf(5, current + 1)
        mastery < 55 -> maxOf(1, current - 1)
        else -> current.coerceIn(1, 5)
    }

    fun recommendation(mastery: Int, weak: List<ConceptPerformance>, topic: CurriculumTopic): LearningRecommendation = when {
        mastery >= 85 -> LearningRecommendation(
            "Advance the challenge",
            "Your performance is strong. Move to application, analysis and higher-order questions.",
            RecommendationAction.ADVANCED_ASSESSMENT
        )
        mastery >= 60 && weak.isNotEmpty() -> LearningRecommendation(
            "Target ${weak.first().concept}",
            "Your overall result is developing, but this concept needs reinforcement.",
            RecommendationAction.REVIEW_CONTENT
        )
        mastery > 0 -> LearningRecommendation(
            "Practice the weak concepts",
            "Return to the relevant content, then complete a short reassessment.",
            RecommendationAction.PRACTICE
        )
        else -> LearningRecommendation(
            "Start ${topic.title}",
            "Explore the source content before taking the diagnostic assessment.",
            RecommendationAction.COMPLETE_TOPIC
        )
    }

    fun badgeEvents(before: TopicProgressEntity?, after: TopicProgressEntity): List<String> {
        val events = mutableListOf<String>()
        if ((before?.completion ?: 0) < 100 && after.completion >= 100) events += "First Topic Completed"
        if ((before?.mastery ?: 0) < 90 && after.mastery >= 90) events += "Topic Master"
        if ((before?.correct ?: 0) < after.correct && after.total > 0 && after.correct == after.total) events += "Perfect Score"
        return events
    }
}
