$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
New-Item -ItemType Directory -Force -Path ".\backups" | Out-Null

$pgRunning = docker ps --filter "name=^caballerito$" --filter "status=running" -q 2>$null
if ($pgRunning) {
    $outFile = ".\backups\caballerito-pg-$timestamp.sql"
    docker exec caballerito pg_dump -U caballerito reservas-caballerito | Out-File -FilePath $outFile -Encoding utf8
    Write-Host "Backup PostgreSQL creado en $outFile"
} elseif (Test-Path ".\prisma\dev.db") {
    Copy-Item ".\prisma\dev.db" ".\backups\caballerito-dev-$timestamp.db"
    Write-Host "Backup SQLite creado en .\backups\caballerito-dev-$timestamp.db"
} elseif (Test-Path ".\dev.db") {
    Copy-Item ".\dev.db" ".\backups\caballerito-dev-$timestamp.db"
    Write-Host "Backup SQLite creado en .\backups\caballerito-dev-$timestamp.db"
} else {
    Write-Host "No se encontró contenedor PostgreSQL activo ni base SQLite local."
}
