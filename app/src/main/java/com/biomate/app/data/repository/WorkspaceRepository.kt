package com.biomate.app.data.repository

import android.content.Context
import com.biomate.app.data.local.FavoriteDao
import com.biomate.app.data.local.FavoriteEntity
import com.biomate.app.data.local.LessonDao
import com.biomate.app.data.local.LessonEntity
import com.biomate.app.data.local.TranslationDao
import com.biomate.app.data.local.UsageEventDao
import com.biomate.app.data.local.UsageEventEntity
import com.biomate.app.util.PdfExporter
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.withContext
import java.io.File

/**
 * The Teacher Workspace's data layer: saving a generated simulation as a
 * durable Lesson, organizing/browsing saved lessons, notes, favorites,
 * and exporting/sharing. A Lesson bundles its quiz (if one was generated)
 * as a JSON blob rather than a separate table - - see LessonEntity's doc
 * comment for why.
 */
class WorkspaceRepository(
    private val lessonDao: LessonDao,
    private val favoriteDao: FavoriteDao,
    private val translationDao: TranslationDao,
    private val usageEventDao: UsageEventDao,
    private val appContext: Context
) {
    suspend fun saveLesson(params: SimulationParams, generatedText: String, imageBase64: String?, quizJson: String?): Long {
        val id = lessonDao.insert(
            LessonEntity(
                topic = params.topic,
                culturalContext = params.culturalContext,
                learnerAge = params.learnerAge,
                learningObjective = params.learningObjective,
                languageDifficulty = params.languageDifficulty,
                pedagogyStyle = params.pedagogyStyle,
                generatedText = generatedText,
                imageBase64 = imageBase64,
                quizJson = quizJson,
                createdAt = System.currentTimeMillis()
            )
        )
        usageEventDao.insert(
            UsageEventEntity(eventType = "lesson_saved", label = params.topic, createdAt = System.currentTimeMillis())
        )
        return id
    }

    suspend fun updateNotes(lessonId: Long, notes: String) = lessonDao.updateNotes(lessonId, notes)

    suspend fun attachQuiz(lessonId: Long, quizJson: String) = lessonDao.attachQuiz(lessonId, quizJson)

    suspend fun deleteLesson(lesson: LessonEntity) = lessonDao.delete(lesson)

    suspend fun getLesson(id: Long): LessonEntity? = lessonDao.getById(id)

    fun observeLessons(): Flow<List<LessonEntity>> = lessonDao.observeAll()

    fun observeLessonsByTopic(query: String): Flow<List<LessonEntity>> = lessonDao.observeByTopic(query)

    fun observeRecentLessons(limit: Int): Flow<List<LessonEntity>> = lessonDao.observeRecent(limit)

    fun observeIsFavorite(refType: String, refId: Long): Flow<Boolean> =
        favoriteDao.observeIsFavorite(refType, refId)

    fun observeFavorites(): Flow<List<FavoriteEntity>> = favoriteDao.observeAll()

    suspend fun setFavorite(refType: String, refId: Long, label: String, isFavorite: Boolean) {
        if (isFavorite) {
            favoriteDao.insert(FavoriteEntity(refType = refType, refId = refId, label = label, createdAt = System.currentTimeMillis()))
        } else {
            favoriteDao.delete(refType, refId)
        }
    }

    /** Renders a Lesson to a PDF file in app-private storage and returns it. */
    suspend fun exportLessonToPdf(lesson: LessonEntity): File = withContext(Dispatchers.IO) {
        PdfExporter.exportLesson(appContext, lesson)
    }
}
