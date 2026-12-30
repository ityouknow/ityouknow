#!/bin/bash
# Perform once from a trusted local terminal. Never commit the secret.
set -euo pipefail
cd "$(dirname "$0")/.."
secret_dir="${BLOG_WEBHOOK_SECRET_DIR:-/tmp/ityouknow-webhook-secret}"
test -s "$secret_dir/secret" || { echo "Missing webhook secret: $secret_dir/secret" >&2; exit 1; }
COPYFILE_DISABLE=1 tar -cf - -C deploy webhook server-deploy.sh -C "$secret_dir" secret |
  ssh -o StrictHostKeyChecking=yes -o UserKnownHostsFile=deploy/ityouknow-known_hosts root@58.87.69.230 \
    'set -eu; umask 077; d=$(mktemp -d); trap '\''rm -rf -- "$d"'\'' EXIT; tar -xf - -C "$d"; bash "$d/webhook/install-server.sh" "$d"'
