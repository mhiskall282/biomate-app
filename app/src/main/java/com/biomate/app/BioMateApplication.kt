package com.biomate.app

import android.app.Application
import com.biomate.app.data.AppContainer
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.launch

class BioMateApplication : Application() {

    // App-lifetime scope for background work that isn't tied to any one
    // screen -- specifically, flushing the offline request queue.
    private val applicationScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onCreate() {
        super.onCreate()
        AppContainer.init(this)

        applicationScope.launch {
            AppContainer.gamificationRepository.recordDailyActivity()
        }

        // Whenever connectivity comes back (drop(1) skips the initial
        // emission on app start, since there's nothing queued yet to
        // flush at cold start), replay anything queued while offline.
        applicationScope.launch {
            AppContainer.connectivityObserver.isOnline
                .distinctUntilChanged()
                .drop(1)
                .collect { online ->
                    if (online) {
                        AppContainer.simulationRepository.flushPendingRequests()
                        AppContainer.translationRepository.flushPendingRequests()
                    }
                }
        }
    }
}
