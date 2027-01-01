import java.io.File

plugins {
  id("com.android.application") version "8.7.2"
  id("org.jetbrains.kotlin.android") version "1.9.24"
}

val keystorePath = System.getenv("KEYSTORE_PATH") ?: ""
val keystoreFile = if (keystorePath.isNotBlank()) File(keystorePath) else null

android {
  namespace = "com.studysprint.focus"
  compileSdk = 35

  defaultConfig {
    applicationId = "com.studysprint.focus"
    minSdk = 24
    targetSdk = 35
    versionCode = 3
    versionName = "1.2.0"
    resValue(
      "string",
      "google_web_client_id",
      project.providers.gradleProperty("googleWebClientId").orElse("").get()
    )
  }

  signingConfigs {
    if (keystoreFile != null && keystoreFile.exists()) {
      create("release") {
        storeFile = keystoreFile
        storePassword = System.getenv("KEYSTORE_PASSWORD") ?: ""
        keyAlias = System.getenv("KEY_ALIAS") ?: "studysprint"
        keyPassword = System.getenv("KEY_PASSWORD") ?: ""
        enableV1Signing = true
        enableV2Signing = true
        enableV3Signing = true
      }
    }
  }

  buildTypes {
    release {
      isDebuggable = false
      isMinifyEnabled = false
      isShrinkResources = false
      if (signingConfigs.findByName("release") != null) {
        signingConfig = signingConfigs.getByName("release")
      }
    }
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
  implementation("androidx.appcompat:appcompat:1.7.0")
  implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
  implementation("androidx.credentials:credentials:1.5.0")
  implementation("androidx.credentials:credentials-play-services-auth:1.5.0")
  implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
}
