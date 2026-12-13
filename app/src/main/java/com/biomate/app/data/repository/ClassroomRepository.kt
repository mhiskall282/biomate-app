package com.biomate.app.data.repository

import com.biomate.app.data.local.AssignmentEntity
import com.biomate.app.data.local.ClassroomDao
import com.biomate.app.data.local.ClassroomEntity
import kotlinx.coroutines.flow.Flow

/**
 * A teacher's own class roster and assignment planner - - kept on this
 * device only. There is deliberately no sync with students' phones here:
 * that would need real student accounts and a backend (see README's
 * Security & scaling section, which covers the same gap). This is
 * genuinely useful as a personal planning list ("who's in 2A, what have
 * I assigned them"), not a claim that BioMate can see what any student
 * has actually done.
 */
class ClassroomRepository(private val classroomDao: ClassroomDao) {

    fun observeClassrooms(): Flow<List<ClassroomEntity>> = classroomDao.observeClassrooms()

    suspend fun createClassroom(name: String, studentNames: List<String>): Long =
        classroomDao.insertClassroom(
            ClassroomEntity(
                name = name,
                studentNamesCsv = studentNames.joinToString(","),
                createdAt = System.currentTimeMillis()
            )
        )

    suspend fun deleteClassroom(classroom: ClassroomEntity) = classroomDao.deleteClassroom(classroom)

    fun observeAssignments(classroomId: Long): Flow<List<AssignmentEntity>> =
        classroomDao.observeAssignments(classroomId)

    suspend fun addAssignment(classroomId: Long, topic: String, dueDate: Long, notes: String) =
        classroomDao.insertAssignment(
            AssignmentEntity(classroomId = classroomId, topic = topic, dueDate = dueDate, notes = notes, createdAt = System.currentTimeMillis())
        )

    suspend fun deleteAssignment(assignment: AssignmentEntity) = classroomDao.deleteAssignment(assignment)
}
