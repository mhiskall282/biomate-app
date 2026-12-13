package com.biomate.app.data.repository

import com.biomate.app.data.local.SpecimenDao
import com.biomate.app.data.local.SpecimenEntity
import com.biomate.app.data.remote.SpecimenIdentification
import kotlinx.coroutines.flow.Flow

/** Caches Identify-screen results locally so past identifications survive an app restart. */
class SpecimenRepository(private val specimenDao: SpecimenDao) {

    suspend fun save(identification: SpecimenIdentification): Long = specimenDao.insert(
        SpecimenEntity(
            commonName = identification.commonName,
            scientificName = identification.scientificName,
            confidencePercent = identification.confidencePercent,
            kingdom = identification.kingdom,
            phylum = identification.phylum,
            family = identification.family,
            description = identification.description,
            habitatOrCare = identification.habitatOrCare,
            createdAt = System.currentTimeMillis()
        )
    )

    fun observeRecent(limit: Int): Flow<List<SpecimenEntity>> = specimenDao.observeRecent(limit)

    fun observeAll(): Flow<List<SpecimenEntity>> = specimenDao.observeAll()

    suspend fun delete(specimen: SpecimenEntity) = specimenDao.delete(specimen)
}
