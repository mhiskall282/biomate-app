plugins {
    id("com.android.application") version "8.5.0" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
    // Version pinned to match the Kotlin plugin above exactly -- KSP
    // releases are versioned as "<kotlin-version>-<ksp-release>" and a
    // mismatch here is a common cause of confusing Gradle sync failures.
    id("com.google.devtools.ksp") version "1.9.24-1.0.20" apply false
}
