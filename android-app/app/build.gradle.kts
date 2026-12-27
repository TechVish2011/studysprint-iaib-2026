plugins {
  id("com.android.application") version "8.6.1"
  id("org.jetbrains.kotlin.android") version "1.9.24"
}

android {
  namespace = "com.studysprint.focus"
  compileSdk = 35

  defaultConfig {
    applicationId = "com.studysprint.focus"
    minSdk = 26
    targetSdk = 34
    versionCode = 1
    versionName = "1.0.0"
    resValue(
      "string",
      "google_web_client_id",
      project.providers.gradleProperty("googleWebClientId").orElse("").get()
    )
  }

  buildTypes {
    debug {
      if (project.providers.gradleProperty("nativePreview").isPresent) {
        applicationIdSuffix = ".preview"
        versionNameSuffix = "-preview"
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
  implementation("androidx.webkit:webkit:1.12.1")
  implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
  implementation("androidx.credentials:credentials:1.5.0")
  implementation("androidx.credentials:credentials-play-services-auth:1.5.0")
  implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
}
