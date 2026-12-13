package com.biomate.app.util

import android.content.Context
import android.graphics.Color
import android.graphics.Paint
import android.graphics.pdf.PdfDocument
import com.biomate.app.data.local.LessonEntity
import com.biomate.app.data.remote.Quiz
import com.google.gson.Gson
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Renders a saved Lesson to a simple, readable PDF using Android's native
 * android.graphics.pdf.PdfDocument - no extra library needed. Formatting
 * is intentionally basic (wrapped text, simple headers, manual pagination)
 * rather than richly typeset; the goal is a shareable, printable copy of
 * a lesson + its quiz, not a polished publication layout.
 */
object PdfExporter {

    private const val PAGE_WIDTH = 595  // A4 at 72dpi points
    private const val PAGE_HEIGHT = 842
    private const val MARGIN_LEFT = 40f
    private const val MARGIN_RIGHT = 40f
    private const val MARGIN_TOP = 50f
    private const val MARGIN_BOTTOM = 50f
    private const val CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT

    fun exportLesson(context: Context, lesson: LessonEntity): File {
        val document = PdfDocument()

        val titlePaint = Paint().apply { textSize = 20f; isFakeBoldText = true; color = Color.BLACK }
        val headerPaint = Paint().apply { textSize = 14f; isFakeBoldText = true; color = Color.BLACK }
        val bodyPaint = Paint().apply { textSize = 11f; color = Color.BLACK }
        val metaPaint = Paint().apply { textSize = 9.5f; color = Color.DKGRAY }

        var pageNumber = 1
        var page = document.startPage(PdfDocument.PageInfo.Builder(PAGE_WIDTH, PAGE_HEIGHT, pageNumber).create())
        var canvas = page.canvas
        var y = MARGIN_TOP

        fun newPageIfNeeded(neededSpace: Float) {
            if (y + neededSpace > PAGE_HEIGHT - MARGIN_BOTTOM) {
                document.finishPage(page)
                pageNumber++
                page = document.startPage(PdfDocument.PageInfo.Builder(PAGE_WIDTH, PAGE_HEIGHT, pageNumber).create())
                canvas = page.canvas
                y = MARGIN_TOP
            }
        }

        fun drawWrapped(text: String, paint: Paint, lineSpacing: Float = 1.4f) {
            val lineHeight = paint.textSize * lineSpacing
            text.split("\n").forEach { paragraph ->
                if (paragraph.isBlank()) {
                    y += lineHeight * 0.5f
                    return@forEach
                }
                var line = ""
                paragraph.split(" ").forEach { word ->
                    val test = if (line.isEmpty()) word else "$line $word"
                    if (paint.measureText(test) > CONTENT_WIDTH) {
                        newPageIfNeeded(lineHeight)
                        canvas.drawText(line, MARGIN_LEFT, y, paint)
                        y += lineHeight
                        line = word
                    } else {
                        line = test
                    }
                }
                if (line.isNotEmpty()) {
                    newPageIfNeeded(lineHeight)
                    canvas.drawText(line, MARGIN_LEFT, y, paint)
                    y += lineHeight
                }
                y += lineHeight * 0.3f
            }
        }

        // - Title & metadata -
        newPageIfNeeded(30f)
        canvas.drawText("BioMate Lesson: ${lesson.topic}", MARGIN_LEFT, y, titlePaint)
        y += 28f

        val dateStr = SimpleDateFormat("MMM d, yyyy", Locale.US).format(Date(lesson.createdAt))
        drawWrapped(
            "Cultural angle: ${lesson.culturalContext.ifBlank { "\u2014" }}   |   " +
                "Learner age: ${lesson.learnerAge.ifBlank { "\u2014" }}   |   " +
                "Objective: ${lesson.learningObjective.ifBlank { "\u2014" }}",
            metaPaint
        )
        drawWrapped(
            "Difficulty: ${lesson.languageDifficulty}   |   Pedagogy: ${lesson.pedagogyStyle}   |   Saved: $dateStr",
            metaPaint
        )
        y += 8f
        newPageIfNeeded(2f)
        canvas.drawLine(MARGIN_LEFT, y, (PAGE_WIDTH - MARGIN_RIGHT), y, metaPaint)
        y += 18f

        // - Body -
        newPageIfNeeded(20f)
        canvas.drawText("Lesson", MARGIN_LEFT, y, headerPaint)
        y += 20f
        drawWrapped(lesson.generatedText, bodyPaint)
        y += 12f

        // - Notes -
        if (lesson.notes.isNotBlank()) {
            newPageIfNeeded(20f)
            canvas.drawText("Teacher notes", MARGIN_LEFT, y, headerPaint)
            y += 20f
            drawWrapped(lesson.notes, bodyPaint)
            y += 12f
        }

        // - Quiz (with answers - this copy is for the teacher) -
        val quiz: Quiz? = lesson.quizJson?.let { json ->
            runCatching { Gson().fromJson(json, Quiz::class.java) }.getOrNull()
        }
        if (quiz != null && quiz.questions.isNotEmpty()) {
            newPageIfNeeded(20f)
            canvas.drawText("Quiz (with answer key)", MARGIN_LEFT, y, headerPaint)
            y += 20f
            quiz.questions.forEachIndexed { index, q ->
                drawWrapped("${index + 1}. [${q.type}] ${q.question}", bodyPaint)
                q.options?.let { opts -> drawWrapped("   Options: ${opts.joinToString(", ")}", metaPaint) }
                drawWrapped("   Answer: ${q.correctAnswer}", metaPaint)
                drawWrapped("   Why: ${q.explanation}", metaPaint)
                y += 6f
            }
        }

        document.finishPage(page)

        val safeTopic = lesson.topic.replace(Regex("[^A-Za-z0-9]+"), "_").trim('_').ifBlank { "lesson" }
        val outDir = File(context.getExternalFilesDir(null), "exports").apply { mkdirs() }
        val file = File(outDir, "BioMate_${safeTopic}_${lesson.id}.pdf")
        FileOutputStream(file).use { document.writeTo(it) }
        document.close()
        return file
    }

    /**
     * Renders every given simulation trial into one PDF lab report --
     * table-style rows (parameters, rate, limiting factor, and any AI
     * explanation attached). A separate self-contained function rather
     * than sharing exportLesson's local drawWrapped/newPageIfNeeded
     * closures, which are scoped to that function only; the modest
     * duplication here is a deliberately low-risk choice over refactoring
     * already-working code.
     */
    fun exportSimulationTrials(context: Context, trials: List<com.biomate.app.data.local.SimulationTrialEntity>): File {
        val document = PdfDocument()

        val titlePaint = Paint().apply { textSize = 20f; isFakeBoldText = true; color = Color.BLACK }
        val headerPaint = Paint().apply { textSize = 13f; isFakeBoldText = true; color = Color.BLACK }
        val bodyPaint = Paint().apply { textSize = 11f; color = Color.BLACK }
        val metaPaint = Paint().apply { textSize = 9.5f; color = Color.DKGRAY }

        var pageNumber = 1
        var page = document.startPage(PdfDocument.PageInfo.Builder(PAGE_WIDTH, PAGE_HEIGHT, pageNumber).create())
        var canvas = page.canvas
        var y = MARGIN_TOP

        fun newPageIfNeeded(neededSpace: Float) {
            if (y + neededSpace > PAGE_HEIGHT - MARGIN_BOTTOM) {
                document.finishPage(page)
                pageNumber++
                page = document.startPage(PdfDocument.PageInfo.Builder(PAGE_WIDTH, PAGE_HEIGHT, pageNumber).create())
                canvas = page.canvas
                y = MARGIN_TOP
            }
        }

        fun drawWrapped(text: String, paint: Paint, lineSpacing: Float = 1.4f) {
            val lineHeight = paint.textSize * lineSpacing
            text.split("\n").forEach { paragraph ->
                if (paragraph.isBlank()) { y += lineHeight * 0.5f; return@forEach }
                var line = ""
                paragraph.split(" ").forEach { word ->
                    val test = if (line.isEmpty()) word else "$line $word"
                    if (paint.measureText(test) > CONTENT_WIDTH) {
                        newPageIfNeeded(lineHeight)
                        canvas.drawText(line, MARGIN_LEFT, y, paint)
                        y += lineHeight
                        line = word
                    } else {
                        line = test
                    }
                }
                if (line.isNotEmpty()) {
                    newPageIfNeeded(lineHeight)
                    canvas.drawText(line, MARGIN_LEFT, y, paint)
                    y += lineHeight
                }
                y += lineHeight * 0.3f
            }
        }

        newPageIfNeeded(30f)
        canvas.drawText("BioMate Lab Report", MARGIN_LEFT, y, titlePaint)
        y += 24f
        val dateStr = SimpleDateFormat("MMM d, yyyy h:mm a", Locale.US).format(Date())
        drawWrapped("Generated: $dateStr   |   ${trials.size} trial(s)", metaPaint)
        y += 6f
        newPageIfNeeded(2f)
        canvas.drawLine(MARGIN_LEFT, y, (PAGE_WIDTH - MARGIN_RIGHT), y, metaPaint)
        y += 18f

        trials.forEach { trial ->
            newPageIfNeeded(20f)
            val trialDate = SimpleDateFormat("MMM d, h:mm a", Locale.US).format(Date(trial.createdAt))
            canvas.drawText("${trial.simulationType} \u2014 ${trial.trialName}", MARGIN_LEFT, y, headerPaint)
            y += 18f
            drawWrapped("Parameters: ${trial.parametersSummary}", bodyPaint)
            drawWrapped("Rate: ${trial.calculatedRate.toInt()}%   |   Limiting factor: ${trial.limitingFactor}   |   $trialDate", metaPaint)
            trial.aiExplanation?.let { drawWrapped("AI explanation: $it", bodyPaint) }
            y += 10f
            newPageIfNeeded(2f)
            canvas.drawLine(MARGIN_LEFT, y, (PAGE_WIDTH - MARGIN_RIGHT), y, metaPaint)
            y += 14f
        }

        document.finishPage(page)

        val outDir = File(context.getExternalFilesDir(null), "exports").apply { mkdirs() }
        val file = File(outDir, "BioMate_Lab_Report_${System.currentTimeMillis()}.pdf")
        FileOutputStream(file).use { document.writeTo(it) }
        document.close()
        return file
    }
}
