#!/usr/bin/env bash
# Server-side release script (~/app). Needs only Docker + this folder (compose file, nginx/, .env).
# Images are NOT pulled from a registry: scripts/ship.sh loads them here (docker load) before calling this.
#   ./deploy.sh <tag>      (re)start the stack on images gamesite-{backend,frontend}:<tag>
#   ./deploy.sh rollback   redeploy the tag that was running before the current one
#   ./deploy.sh status     show tag history and containers
# The tag history lives in .deployed-tags (last line = running tag).
set -euo pipefail
cd "$(dirname "$0")"

STATE=.deployed-tags
[ -f .env ] || { echo "Missing .env (copy .env.example and fill it in)"; exit 1; }
compose() { docker compose --env-file .env "$@"; }
running() { tail -n1 "$STATE" 2>/dev/null || true; }
# The running tag also goes into .env, so plain `docker compose ...` (logs, exec, psql) works in ~/app.
set_tag() { sed -i '/^TAG=/d' .env; echo "TAG=$1" >> .env; }

healthy() {
  # Through the real chain frontend -> backend, from inside the frontend container (node has fetch).
  for _ in $(seq 1 45); do
    if compose exec -T frontend node -e \
      "fetch('http://127.0.0.1:3000/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
      return 0
    fi
    sleep 2
  done
  return 1
}

deploy() {
  local tag=$1 prev
  prev=$(running)
  for img in gamesite-backend:$tag gamesite-frontend:$tag; do
    docker image inspect "$img" >/dev/null 2>&1 || { echo "!! image $img is not on this server (run scripts/ship.sh $tag)"; exit 1; }
  done
  echo ">> deploying '$tag' (currently: '${prev:-none}')"
  export TAG=$tag
  chmod +x nginx/reload-loop.sh init-letsencrypt.sh
  ./init-letsencrypt.sh            # no-op once the certificate exists
  compose up -d --remove-orphans
  if healthy; then
    [ "$prev" = "$tag" ] || echo "$tag" >> "$STATE"
    set_tag "$tag"
    echo ">> OK: $tag is up"
    # keep the images of the last 3 releases for rollback, drop older ones
    keep=$(tail -n3 "$STATE" | tr '\n' '|'); keep=${keep%|}
    docker images --format '{{.Repository}}:{{.Tag}}' | grep -E '^gamesite-(backend|frontend):' \
      | grep -vE ":(${keep})$" | xargs -r docker rmi >/dev/null 2>&1 || true
  else
    echo "!! health check failed for $tag"
    compose logs --tail 40 backend frontend || true
    if [ -n "$prev" ] && [ "$prev" != "$tag" ]; then
      echo "!! rolling back to $prev"
      export TAG=$prev
      compose up -d --remove-orphans
      set_tag "$prev"
    fi
    exit 1
  fi
}

case "${1:-}" in
  ""|-h|--help) sed -n '2,7p' "$0" ;;
  status)  echo "history: $(tr '\n' ' ' < "$STATE" 2>/dev/null)"; TAG=$(running) compose ps ;;
  rollback)
    [ "$(wc -l < "$STATE" 2>/dev/null || echo 0)" -ge 2 ] || { echo "No previous release recorded"; exit 1; }
    prev=$(tail -n2 "$STATE" | head -n1)
    sed -i '$d' "$STATE"   # forget the broken release so a second rollback goes further back
    deploy "$prev" ;;
  *) deploy "$1" ;;
esac
