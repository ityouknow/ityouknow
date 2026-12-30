#!/bin/bash
set -euo pipefail
umask 077
base=/var/lib/ityouknow-webhook
user=ityouknow-builder
pending="$base/queue/pending"
request="$base/state/request"
# Consume before building; new pushes create a new pending file.
if ! mv -fT -- "$pending" "$request"; then exit 0; fi
if [ ! -f "$request" ] || [ -L "$request" ]; then rm -f -- "$request"; exit 1; fi
IFS= read -r requested < "$request" || true
rm -f -- "$request"
[[ "$requested" =~ ^[0-9a-f]{40}$ ]] || exit 1
sha=$(runuser -u "$user" -- /usr/local/lib/ityouknow-webhook/build.sh fetch)
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || exit 1
if [ -f "$base/state/current-sha" ] && [ "$(cat "$base/state/current-sha")" = "$sha" ]; then
  echo "Already deployed $sha"
  exit 0
fi
echo "Requested $requested; building current master $sha"
runuser -u "$user" -- /usr/local/lib/ityouknow-webhook/build.sh build "$sha"
runuser -u "$user" -- tar -czf - -C "$base/work/repo" out legacy.conf checksums.txt |
  SSH_ORIGINAL_COMMAND="deploy $sha" /usr/local/sbin/ityouknow-deploy
printf '%s\n' "$sha" > "$base/state/current-sha.tmp"
mv -f "$base/state/current-sha.tmp" "$base/state/current-sha"
