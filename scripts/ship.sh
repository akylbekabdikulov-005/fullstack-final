#!/usr/bin/env bash
# Build the release images HERE and ship them to the server as files: no registry, no source on the server.
#   ./scripts/ship.sh 1.0.0                 build, send, deploy
#   ./scripts/ship.sh 1.0.0 --no-build      send already built images
# Server and key come from the environment:  SERVER=user@1.2.3.4 SSH_KEY=~/.ssh/server-key ./scripts/ship.sh 1.0.0
# The server folder ~/app receives deploy/ (compose, nginx, scripts). Its .env is created by you once.
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION=${1:-}; shift || true
BUILD=true
for a in "$@"; do case $a in --no-build) BUILD=false ;; *) echo "unknown option $a"; exit 2 ;; esac; done
[[ $VERSION =~ ^[0-9]+\.[0-9]+\.[0-9]+([-.][0-9A-Za-z.]+)?$ ]] || { echo "Usage: $0 <version, e.g. 1.0.0> [--no-build]"; exit 2; }
SERVER=${SERVER:?set SERVER=user@host}
SSH_KEY=${SSH_KEY:-$HOME/.ssh/id_ed25519}
SSH=(ssh -i "$SSH_KEY" -o ServerAliveInterval=30 "$SERVER")
BACKEND=gamesite-backend:$VERSION
FRONTEND=gamesite-frontend:$VERSION
REV=$(git rev-parse --short HEAD 2>/dev/null || echo unknown)

if $BUILD; then
  LABELS=(--label "org.opencontainers.image.version=$VERSION" --label "org.opencontainers.image.revision=$REV")
  echo ">> build $BACKEND (native, ~6 min)"
  docker build --platform linux/amd64 -f backend/Dockerfile.native "${LABELS[@]}" -t "$BACKEND" backend
  echo ">> build $FRONTEND"
  docker build --platform linux/amd64 "${LABELS[@]}" -t "$FRONTEND" frontend
fi

echo ">> config -> server:~/app"
"${SSH[@]}" 'mkdir -p ~/app/nginx'
scp -i "$SSH_KEY" -q -r deploy/docker-compose.yml deploy/deploy.sh deploy/init-letsencrypt.sh deploy/.env.example "$SERVER:app/"
scp -i "$SSH_KEY" -q -r deploy/nginx/templates deploy/nginx/snippets deploy/nginx/reload-loop.sh "$SERVER:app/nginx/"
"${SSH[@]}" 'cd ~/app && chmod +x deploy.sh init-letsencrypt.sh nginx/reload-loop.sh && test -f .env || { echo "!! create ~/app/.env from .env.example first"; exit 1; }'

echo ">> images -> server (docker save | gzip | ssh docker load)"
docker save "$BACKEND" "$FRONTEND" | gzip -1 | "${SSH[@]}" 'gunzip | docker load'

echo ">> deploy"
"${SSH[@]}" "cd ~/app && ./deploy.sh $VERSION"
