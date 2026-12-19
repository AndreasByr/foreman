#!/usr/bin/env bash
# foreman gateway check entry point (cron or systemd timer). Loads dispatcher.env when present, then runs gateway-check.mjs.
#   gateway-check.sh [--config <file>]
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="${FOREMAN_DISPATCHER_ENV:-$DIR/dispatcher.env}"
if [ -f "$ENV_FILE" ]; then set -a; . "$ENV_FILE"; set +a; fi
exec node "$DIR/gateway-check.mjs" "$@"
