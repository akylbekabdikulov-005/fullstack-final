#!/usr/bin/env bash
# End-to-end check of a running stack:  ./scripts/smoke.sh [base-url]   (default http://localhost:13000)
# Read-only except one optional feedback row: set SMOKE_FEEDBACK=1 to also post a test review.
set -euo pipefail
BASE=${1:-http://localhost:13000}
fail() { echo "FAIL: $*"; exit 1; }
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }

echo "== $BASE"
[ "$(code "$BASE/")" = 200 ] || fail "/"
[ "$(code "$BASE/api/v1/health")" = 200 ] || fail "/api/v1/health"
cat=$(curl -fsS "$BASE/api/v1/game") || fail "/api/v1/game"
slug=$(echo "$cat" | grep -o '"slug":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "game   : $slug"
[ "$(code "$BASE/games/$slug")" = 308 ] || fail "old /games/<slug> links should redirect home"
[ "$(code "$BASE/no-such-page")" = 404 ] || fail "unknown page should be 404"

# Downloads: 302 to an https file outside this server, unknown build 404.
for id in $(echo "$cat" | grep -o '"id":"[^"]*"' | cut -d'"' -f4); do
  loc=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$BASE/api/v1/download/$id")
  echo "build  : $id -> $loc"
  [[ $loc == "302 https://"* ]] || fail "download $id should redirect to https"
done
[ "$(code "$BASE/api/v1/download/nope")" = 404 ] || fail "unknown build should be 404"

# Auth: admin pages closed, wrong password refused, removed endpoints gone.
[ "$(code "$BASE/api/v1/admin/stats")" = 401 ] || fail "anonymous admin should be 401"
c=$(code -X POST -H 'content-type: application/json' -d '{"email":"nobody@example.com","password":"x"}' "$BASE/api/v1/auth/admin")
[ "$c" = 401 ] || [ "$c" = 429 ] || fail "wrong admin password should be 401/429, got $c"
[ "$(code -X POST -H 'content-type: application/json' -d '{}' "$BASE/api/v1/auth/google")" != 200 ] || fail "google login must be gone"

# Feedback validation (does not store anything): bad e-mail -> 400.
[ "$(code -X POST -H 'content-type: application/json' -d '{"email":"bad","rating":5,"reviewText":"x"}' "$BASE/api/v1/feedback")" = 400 ] || fail "invalid e-mail should be 400"
if [ "${SMOKE_FEEDBACK:-}" = 1 ]; then
  [ "$(code -X POST -H 'content-type: application/json' -d '{"email":"smoke@example.com","name":"Smoke test","rating":5,"reviewText":"smoke test","referralSource":"Other","platform":"windows"}' "$BASE/api/v1/feedback")" = 201 ] || fail "feedback"
fi
echo "OK"
