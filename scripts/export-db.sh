#!/bin/bash
# ──────────────────────────────────────────────────────
# Export de la base de données locale → fichier SQL
# puis import sur Railway PostgreSQL
# ──────────────────────────────────────────────────────

set -e

# ── CONFIG — à modifier selon ton setup local ──────────
LOCAL_DB="agano_shop"
LOCAL_USER="benickah"
LOCAL_HOST="127.0.0.1"
LOCAL_PORT="5432"
EXPORT_FILE="backup_$(date +%Y%m%d_%H%M%S).sql"

echo "📦 Export de la base '$LOCAL_DB'..."
pg_dump \
  -h $LOCAL_HOST \
  -p $LOCAL_PORT \
  -U $LOCAL_USER \
  -d $LOCAL_DB \
  --no-owner \
  --no-acl \
  -F p \
  -f $EXPORT_FILE

echo "✅ Exporté dans: $EXPORT_FILE"
echo ""
echo "──────────────────────────────────────────────────"
echo "ÉTAPE SUIVANTE — Import sur Railway:"
echo ""
echo "1. Récupère l'URL PostgreSQL Railway depuis:"
echo "   Dashboard Railway > Postgres service > Connect > Public URL"
echo "   Format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE"
echo ""
echo "2. Lance cette commande en remplaçant RAILWAY_URL:"
echo ""
echo "   psql RAILWAY_URL < $EXPORT_FILE"
echo ""
echo "   Exemple:"
echo "   psql postgresql://postgres:xxxx@roundhouse.proxy.rlwy.net:12345/railway < $EXPORT_FILE"
echo "──────────────────────────────────────────────────"
