param(
  [Parameter(Mandatory = $true)][string]$ProjectId,
  [Parameter(Mandatory = $true)][string]$FirestoreBucket,
  [switch]$Execute
)

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDir = Join-Path $PSScriptRoot "..\backups\$timestamp"
$firestoreUri = "gs://$FirestoreBucket/firestore/$timestamp"

if (-not $Execute) {
  Write-Host "Simulación: no se modificó producción."
  Write-Host "RTDB -> $backupDir\rtdb.json"
  Write-Host "Firestore -> $firestoreUri"
  Write-Host "Repite con -Execute después de revisar proyecto y bucket."
  exit 0
}

New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
firebase database:get / --project $ProjectId --output (Join-Path $backupDir "rtdb.json")
if ($LASTEXITCODE -ne 0) { throw "Falló el respaldo de RTDB." }
gcloud firestore export $firestoreUri --project $ProjectId
if ($LASTEXITCODE -ne 0) { throw "Falló el respaldo de Firestore." }
Write-Host "Respaldo terminado: $backupDir y $firestoreUri"
