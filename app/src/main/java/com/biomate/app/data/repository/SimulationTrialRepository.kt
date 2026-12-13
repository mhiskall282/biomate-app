package com.biomate.app.data.repository

import android.content.Context
import com.biomate.app.data.local.SimulationTrialDao
import com.biomate.app.data.local.SimulationTrialEntity
import com.biomate.app.util.PdfExporter
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.withContext
import java.io.File

/**
 * Saved runs of the numeric interactive simulations (Photosynthesis,
 * Enzyme Kinetics) - - backs the "My Trials" list and PDF lab-report
 * export. The optional AI narrative on a trial goes through
 * SimulationRepository.explainTrial(); this repository only owns
 * persistence + export, keeping the OpenAI call in the one repository
 * that already owns all AI calls.
 */
class SimulationTrialRepository(
    private val simulationTrialDao: SimulationTrialDao,
    private val appContext: Context
) {

    suspend fun saveTrial(
        simulationType: String,
        trialName: String,
        parametersSummary: String,
        calculatedRate: Double,
        limitingFactor: String
    ): Long = simulationTrialDao.insert(
        SimulationTrialEntity(
            simulationType = simulationType,
            trialName = trialName,
            parametersSummary = parametersSummary,
            calculatedRate = calculatedRate,
            limitingFactor = limitingFactor,
            createdAt = System.currentTimeMillis()
        )
    )

    suspend fun attachExplanation(trialId: Long, explanation: String) =
        simulationTrialDao.attachExplanation(trialId, explanation)

    fun observeAll(): Flow<List<SimulationTrialEntity>> = simulationTrialDao.observeAll()

    fun observeByType(type: String): Flow<List<SimulationTrialEntity>> = simulationTrialDao.observeByType(type)

    suspend fun deleteTrial(trial: SimulationTrialEntity) = simulationTrialDao.delete(trial)

    /** Renders all given trials into one PDF lab report in app-private storage and returns it. */
    suspend fun exportTrialsToPdf(trials: List<SimulationTrialEntity>): File = withContext(Dispatchers.IO) {
        PdfExporter.exportSimulationTrials(appContext, trials)
    }
}
