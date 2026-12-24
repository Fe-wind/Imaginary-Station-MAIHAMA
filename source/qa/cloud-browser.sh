#!/usr/bin/env bash
# Reproducible, unprivileged software-WebGL test browser; no CI or deployment.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cache="${MAIHAMA_BROWSER_CACHE:-/tmp/maihama-browser-runtime}"
mkdir -p "$cache/npm" "$cache/npm-cache"
if [[ -z "${CHROMIUM:-}" ]]; then
  if [[ ! -f "$cache/npm/node_modules/@sparticuz/chromium/package.json" ]]; then
    npm --cache "$cache/npm-cache" --prefix "$cache/npm" install --ignore-scripts --no-audit --no-fund --save-exact @sparticuz/chromium@158.0.1
  fi
  CHROMIUM="$(cd "$cache/npm" && node --input-type=module -e 'import chromium from "@sparticuz/chromium"; console.log(await chromium.executablePath())')"
  export CHROMIUM
fi
# Use Playwright from the current development environment, or install privately.
if ! node -e 'require("playwright")' >/dev/null 2>&1; then
  npm --cache "$cache/npm-cache" --prefix "$cache/npm" install --ignore-scripts --no-audit --no-fund --save-exact playwright@1.62.1
  export NODE_PATH="$cache/npm/node_modules${NODE_PATH:+:$NODE_PATH}"
fi
node "$root/qa/browser-smoke.cjs" "${1:-$cache/evidence}"
