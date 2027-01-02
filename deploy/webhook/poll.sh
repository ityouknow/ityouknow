#!/bin/bash
# Recover missed deliveries by checking the public master ref.
set -euo pipefail
base=/var/lib/ityouknow-webhook
state=$(systemctl show -p ActiveState --value ityouknow-webhook-build.service)
if [[ "$state" == activating || "$state" == active || -e "$base/queue/pending" ]]; then exit 0; fi
remote=$(timeout 45 runuser -u ityouknow-builder -- env GIT_TERMINAL_PROMPT=0 git -c http.version=HTTP/1.1 ls-remote --exit-code https://github.com/ityouknow/ityouknow.git refs/heads/master)
read -r sha ref <<< "$remote"
[[ "$sha" =~ ^[0-9a-f]{40}$ && "$ref" == refs/heads/master ]]
if [[ -f "$base/state/current-sha" && $(cat "$base/state/current-sha") == "$sha" ]]; then exit 0; fi
tmp=$(mktemp "$base/state/poll.XXXXXX")
trap 'rm -f -- "$tmp"' EXIT
printf '%s\n' "$sha" > "$tmp"
mv -fT "$tmp" "$base/queue/pending"
echo "Poll queued master $sha"
