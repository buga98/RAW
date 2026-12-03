#!/bin/bash
# RAW V574 private Mac client bootstrap. Starts SSH tunnel only if needed.
# No token is written to a file. This is a TEST launcher, not product auth.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STUDIO_SSH="${RAW_STUDIO_SSH:-rawssh@192.168.1.103}"
cd "$ROOT"
if [ ! -d node_modules/electron ]; then
  echo "Electron dependencies missing: run npm ci inside $ROOT" >&2
  exit 1
fi
export RAW_V567_REMOTE_PILOT=1
if [ -z "${RAW_V567_TOKEN:-}" ]; then
  printf "Enter NEW private token from Windows Studio: "
  IFS= read -r -s RAW_V567_TOKEN
  printf '\n'
  export RAW_V567_TOKEN
fi
if ! [[ "$RAW_V567_TOKEN" =~ ^[A-Za-z0-9_-]{32,256}$ ]]; then
 echo "Invalid token format. Run the Windows studio launcher and paste the printed token." >&2
 exit 1
fi
STATUS="$(curl -sS -m 5 -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $RAW_V567_TOKEN" http://127.0.0.1:7099/status || true)"
if [ "$STATUS" != "200" ]; then
  if lsof -nP -iTCP:7099 -sTCP:LISTEN 2>/dev/null | grep -q LISTEN; then
    echo "Port 7099 is already in use, but RAW authentication did not pass (HTTP $STATUS)." >&2
    echo "Check the Windows token, studio server, and existing SSH tunnel; do NOT create a duplicate tunnel." >&2
    exit 1
  fi
  echo "Opening private SSH studio tunnel to $STUDIO_SSH (port 7099)."
  ssh -f -N -o ExitOnForwardFailure=yes -L 7099:127.0.0.1:7099 "$STUDIO_SSH"
  STATUS="$(curl -sS -m 8 -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $RAW_V567_TOKEN" http://127.0.0.1:7099/status || true)"
  if [ "$STATUS" != "200" ]; then
    echo "Studio check failed after tunnel (HTTP $STATUS). Confirm the Windows Server token and service." >&2
    exit 1
  fi
fi
echo "RAW Studio link authenticated. Launching RAW Mac client..."
echo "In RAW: Control Room -> Studio Session -> Connect Studio."
npm start
