param(
    [string]$ApkPath = "",
    [string]$Architectures = "arm64-v8a,x86_64"
)

$ErrorActionPreference = "Stop"
${ProgressPreference} = "SilentlyContinue"
Push-Location $PSScriptRoot
try {
    # Copy only public client SDK settings from the existing web configuration.
    $keys = @("FIREBASE_API_KEY", "FIREBASE_AUTH_DOMAIN", "FIREBASE_PROJECT_ID",
        "FIREBASE_DATABASE_URL", "FIREBASE_STORAGE_BUCKET", "FIREBASE_MESSAGING_SENDER_ID",
        "FIREBASE_APP_ID", "FIREBASE_MEASUREMENT_ID", "CAPTCHA_SITE_KEY",
        "CONTACT_API_URL", "SURVEY_API_URL", "REVIEWS_API_URL")
    if (Test-Path ../.env) {
        foreach ($line in Get-Content ../.env) {
            if ($line -match '^\s*VITE_([A-Z0-9_]+)\s*=\s*(.*)$' -and $keys -contains $Matches[1]) {
                $name = "EXPO_PUBLIC_" + $Matches[1]
                if (![Environment]::GetEnvironmentVariable($name, "Process")) {
                    [Environment]::SetEnvironmentVariable($name, $Matches[2].Trim().Trim('"', "'"), "Process")
                }
            }
        }
    }
    foreach ($required in @("FIREBASE_API_KEY", "FIREBASE_PROJECT_ID", "FIREBASE_DATABASE_URL", "FIREBASE_APP_ID")) {
        if (![Environment]::GetEnvironmentVariable("EXPO_PUBLIC_" + $required, "Process")) {
            throw "Falta EXPO_PUBLIC_$required para compilar."
        }
    }
    $env:EXPO_NO_TELEMETRY = "1"
    $env:NODE_ENV = "production"
    if (!(Test-Path ./android/gradlew.bat)) {
        & ./node_modules/.bin/expo.cmd prebuild --platform android --no-install
        if ($LASTEXITCODE -ne 0) { throw "Falló Expo prebuild." }
    }
    Push-Location android
    try {
        $gradleOptions = @(":app:assembleRelease", "-PreactNativeArchitectures=$Architectures",
            "-Dorg.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m",
            "-Pkotlin.incremental=false", "--console=plain", "--max-workers=4")
        & ./gradlew.bat @gradleOptions
        if ($LASTEXITCODE -ne 0) { throw "Falló Gradle assembleRelease." }
    } finally {
        Pop-Location
    }
    $apk = Resolve-Path ./android/app/build/outputs/apk/release/app-release.apk
    if ($ApkPath) {
        $destination = [System.IO.Path]::GetFullPath($ApkPath, (Get-Location).Path)
        New-Item -ItemType Directory -Force (Split-Path $destination) | Out-Null
        Copy-Item -LiteralPath $apk.Path -Destination $destination
        Get-FileHash -Algorithm SHA256 -LiteralPath $destination
    } else {
        Get-FileHash -Algorithm SHA256 -LiteralPath $apk.Path
    }
} finally {
    Pop-Location
}
