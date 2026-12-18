plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val pulsoCommit = providers.gradleProperty("PULSO_COMMIT").orElse("dev").get()

val syncWebUi by tasks.registering(Copy::class) {
    from(rootProject.file("../../ui"))
    include("index.html", "style.css", "app.js", "world.js")
    into(layout.projectDirectory.dir("src/main/assets/ui"))
}

tasks.named("preBuild").configure {
    dependsOn(syncWebUi)
}

android {
    namespace = "dev.danro.pulso"
    compileSdk = 35

    defaultConfig {
        applicationId = "dev.danro.pulso"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
        buildConfigField("String", "PULSO_COMMIT", "\"$pulsoCommit\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    buildFeatures {
        buildConfig = true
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
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
