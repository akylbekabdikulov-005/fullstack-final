#!/usr/bin/env bash
# Regenerates the SAMPLE media in ../media (placeholder art, a 6 s test-pattern trailer, a tiny zip).
# Needs: node, ffmpeg, python3. Real content: see docs/MEDIA.md.
set -euo pipefail
cd "$(dirname "$0")"

[ -d node_modules/sharp ] || npm install --no-audit --no-fund --silent

node sample-svgs.mjs sample-src
node media.mjs optimize sample-src/my-game ../media/my-game > /dev/null
node media.mjs optimize sample-src/poster ../media/my-game --sizes 480,960,1280 > /dev/null   # poster is 1280 max

ffmpeg -y -loglevel error -f lavfi -i "testsrc2=size=1280x720:rate=30" -f lavfi -i "sine=frequency=220:sample_rate=44100" \
  -t 6 -c:v libx264 -pix_fmt yuv420p -preset veryfast -crf 30 -c:a aac -b:a 48k -movflags +faststart \
  ../media/my-game/trailer.mp4
echo "sample media written to ../media/my-game"
