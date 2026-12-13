#!/bin/sh
# Mounted into /docker-entrypoint.d/: reload nginx every 6 hours so certificates renewed by certbot are picked up.
(while :; do sleep 21600; nginx -s reload 2>/dev/null; done) &
