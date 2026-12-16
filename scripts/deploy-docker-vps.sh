#!/usr/bin/env bash
# Déploiement Docker Compose de tekno.ma sur le VPS (161.97.106.228:49222, /opt/tekno)
set -euo pipefail

APP_DIR="/opt/tekno"
BACKUP_DIR="/opt/tekno/backups"
REPO_URL="https://github.com/reda7171/teknoma.git"
BRANCH="main"

cd "$APP_DIR"

# 1. Sauvegarde légère des uploads avant mise à jour
mkdir -p "$BACKUP_DIR"
if [ -d "$APP_DIR/public/uploads" ]; then
  tar -czf "$BACKUP_DIR/uploads_$(date +%Y%m%d_%H%M%S).tar.gz" -C "$APP_DIR/public" uploads 2>/dev/null || true
  ls -1t "$BACKUP_DIR"/uploads_*.tar.gz 2>/dev/null | tail -n +4 | xargs -r rm -f
fi

# 2. Mise à jour du dépôt (public/uploads et .env sont ignorés par git)
git fetch "$REPO_URL" "$BRANCH"
git reset --hard FETCH_HEAD

# 3. Build de l'image applicative et redémarrage sans couper db/redis
docker build --build-arg DEPLOYMENT_VERSION=$(git rev-parse HEAD) -t ghcr.io/reda7171/tekno-app:latest .
docker compose -f docker-compose.vps.yml up -d --no-deps app

# 4. Vérification santé HTTP
for i in $(seq 1 30); do
  if curl -fsS -o /dev/null http://127.0.0.1:3100/fr; then
    echo "Déploiement Docker tekno.ma OK (HTTP 200 sur /fr)"
    exit 0
  fi
  sleep 2
done

echo "Erreur : tekno_app n'a pas répondu sur 127.0.0.1:3100/fr"
exit 1
