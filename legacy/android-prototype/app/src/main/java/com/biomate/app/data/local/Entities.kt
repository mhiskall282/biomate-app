package com.biomate.app.data.local

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

/**
 * A teacher-curated lesson: the result of a Simulate-screen generation that
 * a teacher explicitly chose to keep. A quiz (if generated for this lesson)
 * lives alongside it as [quizJson] rather than in a separate table - - it's
 * conceptually one bundle (topic + explanation + its own quiz), so keeping
 * it as one row avoids a join for what's always fetched together.
 */
@Entity(tableName = "lessons")
data class LessonEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val topic: String,
    val culturalContext: String,
    val learnerAge: String,       // e.g. "15-17" - - free text, not enforced
    val learningObjective: String,
    val languageDifficulty: String, // "Simple" | "Standard" | "Advanced"
    val pedagogyStyle: String,      // "Inquiry-based" | "Project-based" | ...
    val generatedText: String,
    val imageBase64: String?,       // nullable: illustration is opt-in
    val quizJson: String?,          // nullable: serialized List<QuizQuestion>, opt-in
    val notes: String = "",
    val createdAt: Long
)

/** Every translation performed, kept as both a result cache and a history log. */
@Entity(tableName = "translations")
data class TranslationEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val sourceText: String,
    val targetLanguageCode: String,  // e.g. "tw"
    val targetLanguageLabel: String, // e.g. "Twi"
    val translatedText: String,
    val createdAt: Long
)

/**
 * Lightweight, append-only activity feed - - written on EVERY successful
 * simulation or translation, whether or not the teacher later saves it as
 * a Lesson. Powers the Home dashboard's "Recent activity" list, AND
 * doubles as the offline cache: [paramsKey] is a canonical string built
 * from the request's parameters (e.g. "osmosis|Standard|Inquiry-based"
 * for a simulation, or "<sourceText>|tw" for a translation), so a repeat
 * request with the exact same parameters can be served from [fullText]
 * when there's no connectivity, without needing the teacher to have
 * explicitly saved it as a Lesson first.
 */
@Entity(tableName = "history")
data class HistoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val type: String, // "simulation" | "translation"
    val snippet: String,
    val fullText: String,
    val paramsKey: String,
    val createdAt: Long
)

/**
 * A generic bookmark index. Rather than duplicating an isFavorite column on
 * every content table (which risks going out of sync), favoriting anything
 * just adds/removes a row here referencing (refType, refId). [label] is
 * denormalized on purpose - - it lets the Home dashboard show a favorites
 * list with a single query, no join required.
 */
@Entity(tableName = "favorites")
data class FavoriteEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val refType: String, // "lesson" | "translation"
    val refId: Long,
    val label: String,
    val createdAt: Long
)

/**
 * Internal implementation detail (not one of the user-facing content
 * tables): when a simulation or translation is requested with no network
 * connectivity and nothing usable is cached, the request is queued here
 * and replayed automatically once connectivity returns. See
 * ConnectivityObserver + the repositories' `flushPendingRequests()`.
 */
@Entity(tableName = "pending_requests")
data class PendingRequestEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val requestType: String, // "simulation" | "translation"
    val payloadJson: String, // serialized request parameters
    val createdAt: Long
)

/**
 * Internal implementation detail powering the on-device "Usage insights"
 * card in Settings (most-searched topics, most-used language, quiz scores,
 * error frequency). Deliberately local-only - - see the Analytics section
 * in README.md for why this is not the same thing as cross-device/cloud
 * analytics, and what adding that would require.
 */
@Entity(tableName = "usage_events")
data class UsageEventEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val eventType: String, // "topic_searched" | "language_used" | "quiz_completed" | "lesson_saved" | "error"
    val label: String,
    val value: Double? = null, // e.g. quiz score percentage
    val createdAt: Long
)

// ============================================================
// Adaptive learning, spaced repetition, and gamification.
//
// IMPORTANT SCOPE NOTE: all of this tracks whoever is using THIS
// device, on THIS device. There is exactly one learner's progress per
// installed app - - "the student" is whoever picks up the phone. This is
// genuinely useful for a single learner (or a teacher watching their own
// usage), but it is NOT multi-student tracking: a teacher cannot see a
// different student's progress from a different phone without a real
// backend + accounts, the same limitation already covered in README.md's
// Security & scaling section. ClassroomEntity/AssignmentEntity below are
// explicitly a personal planning list for that same reason - - see their
// doc comments.
// ============================================================

/**
 * Rolling mastery record for one topic, on this device. Recomputed every
 * time a quiz is completed for that topic (see LearningRepository).
 */
@Entity(tableName = "student_progress")
data class StudentProgressEntity(
    @PrimaryKey @ColumnInfo(collate = ColumnInfo.NOCASE) val topic: String, // NOCASE: "Osmosis" and "osmosis" are the same tracked topic
    val lastScore: Double,
    val averageScore: Double,
    val attempts: Int,
    val lastStudied: Long,
    val confidenceLevel: String, // "Low" | "Medium" | "High" - - derived from score consistency
    val masteryLevel: String     // "Low" | "Developing" | "Secure" - - derived from averageScore
)

/**
 * Drives spaced repetition: when a topic is next due for review, and how
 * that interval grew or shrank based on the last review's score, per the
 * algorithm in LearningRepository.scheduleNextReview (score>90% doubles
 * the interval, score>70% adds 3 days, otherwise resets to 1 day).
 */
@Entity(tableName = "review_schedule")
data class ReviewScheduleEntity(
    @PrimaryKey @ColumnInfo(collate = ColumnInfo.NOCASE) val topic: String,
    val nextReviewDate: Long,
    val reviewIntervalDays: Int,
    val lastScore: Double
)

/**
 * Single-row table (there is only ever one) holding this device's overall
 * gamification state: total XP and the daily-use streak. A dedicated
 * table rather than SharedPreferences so it can be observed reactively
 * as a Flow like everything else in this app.
 */
@Entity(tableName = "gamification_state")
data class GamificationStateEntity(
    @PrimaryKey val id: Int = 0, // always 0 - - singleton row
    val totalXp: Int = 0,
    val currentStreak: Int = 0,
    val longestStreak: Int = 0,
    val lastActiveDate: String = "" // "yyyy-MM-dd", for streak-day comparison
)

/** One row per unlocked badge - - see GamificationRepository.BADGES for the full rule set. */
@Entity(tableName = "badges")
data class BadgeEntity(
    @PrimaryKey val badgeId: String,
    val unlockedAt: Long
)

/**
 * A teacher's own class roster, kept on this device only -- there is no
 * sync with students' phones (that would need real accounts and a
 * backend). Genuinely useful as the teacher's own planning record: who's
 * in this class, what's been assigned to them, without pretending to be
 * a live multi-student tracking system it isn't.
 */
@Entity(tableName = "classrooms")
data class ClassroomEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val studentNamesCsv: String, // comma-separated -- simple on purpose, see doc comment above
    val createdAt: Long
)

@Entity(tableName = "assignments")
data class AssignmentEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val classroomId: Long,
    val topic: String,
    val dueDate: Long,
    val notes: String = "",
    val createdAt: Long
)

/**
 * A cached result from the Identify screen's photo-based specimen
 * identification, so a student/teacher can browse past identifications
 * without a network round-trip and without losing them when the app
 * closes.
 */
@Entity(tableName = "specimens")
data class SpecimenEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val commonName: String,
    val scientificName: String?,
    val confidencePercent: Int,
    val kingdom: String,
    val phylum: String,
    val family: String?,
    val description: String,
    val habitatOrCare: String,
    val createdAt: Long
)

/**
 * A saved run of a numeric interactive simulation (Photosynthesis or
 * Enzyme Kinetics today -- [simulationType] distinguishes them so both
 * share one table rather than near-duplicate ones). Powers the "My
 * Trials" list and the PDF lab-report export.
 */
@Entity(tableName = "simulation_trials")
data class SimulationTrialEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val simulationType: String, // "Photosynthesis" | "Enzyme Kinetics"
    val trialName: String,
    val parametersSummary: String, // human-readable, e.g. "Light 80, CO2 60, Temp 25C, Water 50"
    val calculatedRate: Double,    // 0-100 scale, consistent across both simulation types
    val limitingFactor: String,
    val aiExplanation: String? = null, // filled in only if "Explain with AI" was used
    val createdAt: Long
)
