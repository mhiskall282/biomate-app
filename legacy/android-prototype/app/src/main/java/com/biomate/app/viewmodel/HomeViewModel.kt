package com.biomate.app.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.biomate.app.data.AppContainer
import com.biomate.app.data.local.BadgeEntity
import com.biomate.app.data.local.FavoriteEntity
import com.biomate.app.data.local.GamificationStateEntity
import com.biomate.app.data.local.LessonEntity
import com.biomate.app.data.local.ReviewScheduleEntity
import com.biomate.app.data.repository.Recommendation
import com.biomate.app.data.repository.WeeklyChallenge
import kotlinx.coroutines.launch

data class HomeUiState(
    val recentLessons: List<LessonEntity> = emptyList(),
    val favorites: List<FavoriteEntity> = emptyList(),
    val recommendation: Recommendation? = null,
    val dueReviews: List<ReviewScheduleEntity> = emptyList(),
    val gamification: GamificationStateEntity = GamificationStateEntity(),
    val badges: List<BadgeEntity> = emptyList(),
    val weeklyChallenge: WeeklyChallenge = WeeklyChallenge(topic = "Osmosis", bonusXp = 25) // overwritten immediately below with the real rotating value
)

/** Backs the Home dashboard: recent lessons, bookmarks, and now the
 *  adaptive-learning + gamification surface (recommendation, due
 *  reviews, XP/streak/badges, weekly challenge). */
class HomeViewModel : ViewModel() {

    var uiState by mutableStateOf(HomeUiState(weeklyChallenge = AppContainer.gamificationRepository.weeklyChallenge()))
        private set

    init {
        viewModelScope.launch {
            AppContainer.workspaceRepository.observeRecentLessons(5).collect { list ->
                uiState = uiState.copy(recentLessons = list)
            }
        }
        viewModelScope.launch {
            AppContainer.workspaceRepository.observeFavorites().collect { list ->
                uiState = uiState.copy(favorites = list)
            }
        }
        viewModelScope.launch {
            uiState = uiState.copy(recommendation = AppContainer.learningRepository.getRecommendation())
        }
        viewModelScope.launch {
            AppContainer.learningRepository.observeDueReviews().collect { list ->
                uiState = uiState.copy(dueReviews = list)
            }
        }
        viewModelScope.launch {
            AppContainer.gamificationRepository.observeState().collect { state ->
                uiState = uiState.copy(gamification = state)
            }
        }
        viewModelScope.launch {
            AppContainer.gamificationRepository.observeBadges().collect { badges ->
                uiState = uiState.copy(badges = badges)
            }
        }
    }

    fun refreshRecommendation() {
        viewModelScope.launch {
            uiState = uiState.copy(recommendation = AppContainer.learningRepository.getRecommendation())
        }
    }
}
