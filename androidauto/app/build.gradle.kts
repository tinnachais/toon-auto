import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.github.triplet.play")
}

// Upload key for Google Play, created by make-upload-key.ps1. keystore.properties and the key
// itself are never committed; without them the release build is simply left unsigned.
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "com.goodoo.car"
    // Google Play: new apps and updates must target Android 16 (API 36) from 31 Aug 2026.
    compileSdk = 36

    defaultConfig {
        applicationId = "com.goodoo.car"
        minSdk = 29
        targetSdk = 36
        versionCode = 15
        versionName = "1.14"
    }

    signingConfigs {
        if (keystoreProps.getProperty("storeFile") != null) {
            create("release") {
                storeFile = file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfigs.findByName("release")?.let { signingConfig = it }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        viewBinding = false
    }
    // Only the signed release build goes to Play; never the debug build.
    playConfigs {
        register("debug") { enabled.set(false) }
    }
}

// Google Play Developer API (Gradle Play Publisher). The service-account JSON key lives outside the
// repo at %USERPROFILE%\.goodoo\play-api.json (or "playApiKey" in keystore.properties).
//   gradlew :app:publishBundle                 -> build + upload to the internal testing track
//   gradlew :app:promoteArtifact --from-track internal --promote-track production
play {
    serviceAccountCredentials.set(file(
        keystoreProps.getProperty("playApiKey")
            ?: "${System.getProperty("user.home")}/.goodoo/play-api.json"
    ))
    track.set("internal")
    defaultToAppBundles.set(true)
    releaseStatus.set(com.github.triplet.gradle.androidpublisher.ReleaseStatus.COMPLETED)
}

dependencies {
    // Android for Cars App Library (templated app + Android Auto projection host)
    implementation("androidx.car.app:app:1.4.0")
    implementation("androidx.car.app:app-projected:1.4.0")

    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.documentfile:documentfile:1.0.1")
    // Keyboard hook in every frame, before the page's own scripts (car screen typing)
    implementation("androidx.webkit:webkit:1.12.1")

    // Local media playback (video + audio) — TextureView composites onto the car VirtualDisplay
    implementation("androidx.media3:media3-exoplayer:1.3.1")
    implementation("androidx.media3:media3-ui:1.3.1")
    // Radio as an Android Auto media app (RadioService)
    implementation("androidx.media3:media3-session:1.3.1")
}
