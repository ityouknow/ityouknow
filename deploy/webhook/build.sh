#!/bin/bash
set -euo pipefail
export PATH="/opt/ityouknow-node/bin:/usr/local/bin:/usr/bin:/bin"
export HOME=/var/lib/ityouknow-webhook/work
export NEXT_TELEMETRY_DISABLED=1
export GIT_TERMINAL_PROMPT=0
repo="$HOME/repo"
url=https://github.com/ityouknow/ityouknow.git
fetch_with_retry() {
  local attempt status
  for attempt in 1 2 3; do
    if timeout -k 10s 420s git -c http.version=HTTP/1.1 \
      -c http.lowSpeedLimit=1024 -c http.lowSpeedTime=45 "$@" >&2; then
      return 0
    else
      status=$?
    fi
    echo "Git fetch attempt $attempt/3 failed (exit $status)" >&2
    if (( attempt < 3 )); then sleep "$((attempt * 5))"; fi
  done
  return "$status"
}

missing_blobs() {
  git rev-list --objects --missing=print "$1^{tree}" | sed -n 's/^?//p'
}

case "${1:-}" in
  fetch)
    mkdir -p "$repo"
    cd "$repo"
    if [ ! -d .git ]; then git init -q; fi
    git config remote.origin.url "$url"
    git config remote.origin.promisor true
    git config remote.origin.partialclonefilter blob:none
    fetch_with_retry fetch --no-tags --depth=1 --filter=blob:none origin refs/heads/master
    sha=$(git rev-parse --verify 'FETCH_HEAD^{commit}')
    missing=$(missing_blobs "$sha")
    if [[ -n "$missing" ]]; then
      mapfile -t blobs <<< "$missing"
      batch=8
      for ((offset=0; offset<${#blobs[@]}; offset+=batch)); do
        echo "Fetching blobs for $sha: $offset/${#blobs[@]} cached" >&2
        fetch_with_retry -c fetch.negotiationAlgorithm=noop fetch --no-tags \
          --no-write-fetch-head --no-auto-maintenance --recurse-submodules=no \
          --filter=blob:none origin "${blobs[@]:offset:batch}"
      done
      missing=$(missing_blobs "$sha")
      [[ -z "$missing" ]] || { echo "Incomplete Git tree for $sha" >&2; exit 1; }
    fi
    git reset --hard "$sha" >&2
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
