// A tiny Compose for Desktop app for the parser tests: src/main gets the
// parser's output and src/test checks that every tag finds a node.
pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
        google()
    }
}

dependencyResolutionManagement {
    repositories {
        mavenCentral()
        google()
    }
}

rootProject.name = "compose-verify"
