#!/bin/sh
set -e
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
mkdir -p ./backups
if [ -n "$POSTGRES_HOST" ]; then
  pg_dump -h "$POSTGRES_HOST" -U "${POSTGRES_USER:-caballerito}" "${POSTGRES_DB:-reservas-caballerito}" > "./backups/caballerito-$TIMESTAMP.sql"
  echo "Backup PostgreSQL creado en ./backups/caballerito-$TIMESTAMP.sql"
elif [ -f "./prisma/dev.db" ]; then
  cp "./prisma/dev.db" "./backups/caballerito-dev-$TIMESTAMP.db"
  echo "Backup SQLite creado en ./backups/caballerito-dev-$TIMESTAMP.db"
fi
