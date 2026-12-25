#!/usr/bin/env bash
set -euo pipefail

: "${APP_KEY:?Set APP_KEY to a generated Laravel key}"
if [[ "$APP_KEY" != base64:* ]]; then
    export APP_KEY="base64:$APP_KEY"
fi
export APP_URL="${APP_URL:-${RENDER_EXTERNAL_URL:-http://localhost:${PORT:-10000}}}"

if (( $# )); then
    exec sahakarya "$@"
fi

export SERVER_HOST=127.0.0.1 SERVER_PORT=8000 TRUST_LOOPBACK_PROXY=true
export REVERB_SERVER_HOST=127.0.0.1 REVERB_SERVER_PORT=8080
export REVERB_HOST=127.0.0.1 REVERB_PORT=8080 REVERB_SCHEME=http
export REVERB_APP_ID=sahakarya REVERB_APP_KEY=sahakarya BROADCAST_CONNECTION=reverb
export PUBLIC_SCHEME="${APP_URL%%:*}"
export CADDY_SITE_ADDRESS="${CADDY_SITE_ADDRESS:-http://:${PORT:-10000}}"
: "${REVERB_APP_SECRET:?Set REVERB_APP_SECRET}"
mkdir -p storage/app/private storage/app/public storage/framework storage/logs

pids=()
stop() {
    if (( ${#pids[@]} )); then
        kill -TERM "${pids[@]}" 2>/dev/null || true
        wait "${pids[@]}" 2>/dev/null || true
    fi
}
trap stop EXIT
trap 'exit 0' TERM INT

sahakarya &
pids+=("$!")
sahakarya reverb:start &
pids+=("$!")
sahakarya queue:work &
pids+=("$!")
sahakarya schedule:work &
pids+=("$!")
caddy run --config /app/deploy/Caddyfile --adapter caddyfile &
pids+=("$!")

wait -n "${pids[@]}"
exit 1
