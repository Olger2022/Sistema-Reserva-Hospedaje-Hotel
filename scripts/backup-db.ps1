$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
New-Item -ItemType Directory -Force -Path ".\backups" | Out-Null

$pgRunning = docker ps --filter "name=caballerito_postgres" --filter "status=running" -q 2>$null
if ($pgRunning) {
    $outFile = ".\backups\caballerito-pg-$timestamp.sql"
    docker exec caballerito_postgres pg_dump -U postgres hospedaje_caballerito | Out-File -FilePath $outFile -Encoding utf8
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
