#!/usr/bin/env bash
# First HTTPS certificate from Let's Encrypt (free). Run once on the server, from ~/app, with TAG set
# (deploy.sh calls it automatically when no certificate exists yet). Renewals are automatic (certbot service).
#   STAGING=1 ./init-letsencrypt.sh   -> test against the Let's Encrypt staging CA (no rate limits, untrusted cert)
set -euo pipefail
cd "$(dirname "$0")"
compose() { docker compose --env-file .env "$@"; }
DOMAIN=$(grep -E '^DOMAIN=' .env | cut -d= -f2-)
[ -n "$DOMAIN" ] || { echo "DOMAIN missing in .env"; exit 1; }
: "${TAG:?export TAG=<release tag> first (deploy.sh does this)}"
export TAG
LIVE=/etc/letsencrypt/live/$DOMAIN

if compose run --rm --no-deps --entrypoint sh certbot -c "test -f /etc/letsencrypt/renewal/$DOMAIN.conf"; then
  echo ">> certificate for $DOMAIN already exists"; exit 0
fi

echo ">> temporary self-signed certificate so nginx can start"
compose run --rm --no-deps --entrypoint sh certbot -c \
  "mkdir -p $LIVE && apk add --no-cache openssl >/dev/null 2>&1 || true; \
   openssl req -x509 -nodes -newkey rsa:2048 -days 1 -subj /CN=localhost \
     -keyout $LIVE/privkey.pem -out $LIVE/fullchain.pem"
compose up -d nginx

echo ">> requesting the real certificate for $DOMAIN"
compose run --rm --no-deps --entrypoint sh certbot -c \
  "rm -rf /etc/letsencrypt/live/$DOMAIN /etc/letsencrypt/archive/$DOMAIN /etc/letsencrypt/renewal/$DOMAIN.conf"
compose run --rm --no-deps --entrypoint certbot certbot certonly --webroot -w /var/www/certbot \
  -d "$DOMAIN" --register-unsafely-without-email --agree-tos --non-interactive \
  --key-type ecdsa ${STAGING:+--staging}

compose exec nginx nginx -s reload
echo ">> HTTPS is on: https://$DOMAIN"
