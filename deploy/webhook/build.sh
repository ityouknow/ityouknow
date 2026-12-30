#!/bin/bash
set -euo pipefail
export PATH="/opt/ityouknow-node/bin:/usr/local/bin:/usr/bin:/bin"
export HOME=/var/lib/ityouknow-webhook/work
export NEXT_TELEMETRY_DISABLED=1
export GIT_TERMINAL_PROMPT=0
repo="$HOME/repo"
url=https://github.com/ityouknow/ityouknow.git
case "${1:-}" in
  fetch)
    mkdir -p "$repo"
    cd "$repo"
    if [ ! -d .git ]; then git init -q; fi
    git fetch --no-tags --depth=1 "$url" refs/heads/master >&2
    git reset --hard FETCH_HEAD >&2
    git clean -fdx >&2
    git rev-parse HEAD
    ;;
  build)
    cd "$repo"
    test "$(git rev-parse HEAD)" = "${2:?Missing commit}"
    npm ci --no-audit --no-fund
    npm run build
    npm run check:export
    node scripts/legacy-redirects.mjs > legacy.conf
    (cd out && sha256sum index.html search-index.json sitemap.xml rss.xml) > checksums.txt
    ;;
  *) exit 2;;
esac
