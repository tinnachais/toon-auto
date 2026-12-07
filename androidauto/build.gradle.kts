// Top-level build file. Versions are managed here and applied per-module.
plugins {
    id("com.android.application") version "8.9.1" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
    // Gradle Play Publisher: upload bundles / listings to Google Play via the Play Developer API
    id("com.github.triplet.play") version "3.12.1" apply false
}
