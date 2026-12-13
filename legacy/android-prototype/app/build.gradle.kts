import java.util.Properties
import java.io.FileInputStream

val localProperties = Properties()
val localPropertiesFile = rootProject.file("local.properties")
if (localPropertiesFile.exists()) {
    localProperties.load(FileInputStream(localPropertiesFile))
}

// Optional -- only needed for `./gradlew bundleRelease` / assembleRelease.
// Debug builds work with zero signing setup, same as always.
val signingProperties = Properties()
val signingPropertiesFile = rootProject.file("signing.properties")
val hasSigningConfig = signingPropertiesFile.exists()
if (hasSigningConfig) {
    signingProperties.load(FileInputStream(signingPropertiesFile))
}

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.biomate.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.biomate.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "0.1.0"

        // Keys are read from local.properties (which is gitignored) and injected
        // at build time into BuildConfig — never hardcoded in source.
        buildConfigField(
            "String",
            "OPENAI_API_KEY",
            "\"${localProperties.getProperty("OPENAI_API_KEY", "")}\""
        )
        buildConfigField(
            "String",
            "KHAYA_API_KEY",
            "\"${localProperties.getProperty("KHAYA_API_KEY", "")}\""
        )
        buildConfigField(
            "String",
            "YOUTUBE_API_KEY",
            "\"${localProperties.getProperty("YOUTUBE_API_KEY", "")}\""
        )
        // Backend-proxy toggle -- see NetworkModule.kt and SETUP.md.
        // Defaults keep direct-to-OpenAI mode exactly as before if unset.
        buildConfigField(
            "boolean",
            "USE_BACKEND_PROXY",
            localProperties.getProperty("USE_BACKEND_PROXY", "false")
        )
        buildConfigField(
            "String",
            "BACKEND_BASE_URL",
            "\"${localProperties.getProperty("BACKEND_BASE_URL", "")}\""
        )
        buildConfigField(
            "String",
            "KHAYA_BASE_URL",
            "\"${localProperties.getProperty("KHAYA_BASE_URL", "https://translation-api.ghananlp.org/")}\""
        )
        buildConfigField(
            "String",
            "BACKEND_APP_TOKEN",
            "\"${localProperties.getProperty("BACKEND_APP_TOKEN", "dev-biomate-token")}\""
        )
    }

    signingConfigs {
        if (hasSigningConfig) {
            create("release") {
                storeFile = file(signingProperties.getProperty("storeFile"))
                storePassword = signingProperties.getProperty("storePassword")
                keyAlias = signingProperties.getProperty("keyAlias")
                keyPassword = signingProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (hasSigningConfig) {
                signingConfig = signingConfigs.getByName("release")
            }
            // Without signing.properties, a release build still compiles but
            // is left unsigned -- fine for local inspection, not installable
            // on a device and not acceptable for Play Console. See SETUP.md
            // "Release build & signing" to set this up properly.
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.14"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.3")
    implementation("androidx.activity:activity-compose:1.9.0")
    implementation("androidx.activity:activity-ktx:1.9.0")

    implementation(platform("androidx.compose:compose-bom:2024.06.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.navigation:navigation-compose:2.7.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.3")

    // Networking
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.squareup.retrofit2:converter-gson:2.11.0")
    implementation("com.squareup.retrofit2:converter-scalars:2.11.0")
    implementation("com.squareup.okhttp3:logging-interceptor:4.12.0")

    // Async image loading (YouTube thumbnails)
    implementation("io.coil-kt:coil-compose:2.6.0")

    // Coroutines (explicit, rather than relying on it arriving transitively
    // via lifecycle-runtime-ktx — safer for a "should just compile" build)
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    // Local persistence (repository layer, offline caching, Teacher Workspace)
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    implementation(libs.androidx.appcompat)
    implementation(libs.material)
    androidTestImplementation(libs.androidx.espresso.core)
    ksp("androidx.room:room-compiler:2.6.1")

    // JSON (pending-request payloads, quiz structured-output parsing)
    implementation("com.google.code.gson:gson:2.11.0")

    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
    debugImplementation("androidx.compose.ui:ui-tooling")
}
