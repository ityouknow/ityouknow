#!/bin/bash
set -Eeuo pipefail
stage=preflight
trap 'rc=$?; echo "Blog installer failed: stage=$stage line=$LINENO exit=$rc command=$BASH_COMMAND" >&2' ERR
export PATH="/usr/local/sbin:/usr/sbin:/sbin:$PATH"
umask 077
src="${1:?Missing installation bundle}"
base=/var/lib/ityouknow-webhook
conf=/etc/nginx/conf.d/ityouknow-https.conf
lib=/usr/local/lib/ityouknow-webhook
test "$(id -u)" = 0
for c in awk wc mktemp install git python3 curl nginx systemctl runuser tar flock sha256sum useradd; do
  command -v "$c" >/dev/null || { echo "Missing required command: $c" >&2; exit 1; }
done
test -s "$src/secret"
test -f "$conf"
grep -q 'www.ityouknow.com' "$conf"
nginx -t
stage=node-runtime
echo "Checking server Node.js runtime..."
# Install an isolated Node.js 22 runtime if needed; leave system Node unchanged.
export PATH="/opt/ityouknow-node/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0])===22?0:1)' 2>/dev/null || ! command -v npm >/dev/null; then
  case "$(uname -m)" in x86_64) arch=x64;; aarch64) arch=arm64;; *) echo "Unsupported Node architecture" >&2; exit 1;; esac
  command -v xz >/dev/null || { echo "Missing xz for Node.js archive" >&2; exit 1; }
  echo "Downloading Node.js 22 for $arch..."
  tmp=$(mktemp -d)
  trap 'rm -rf -- "$tmp"' EXIT
  url=https://nodejs.org/dist/latest-v22.x
  curl --retry 2 --connect-timeout 15 --max-time 300 -fsSL "$url/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt"
  awk -v arch="$arch" '$2 ~ ("^node-v22[.][0-9]+[.][0-9]+-linux-" arch "[.]tar[.]xz$") {print}' "$tmp/SHASUMS256.txt" > "$tmp/checksum"
  test "$(wc -l < "$tmp/checksum")" -eq 1
  name=$(awk '{print $2}' "$tmp/checksum")
  curl --retry 2 --connect-timeout 15 --max-time 300 -fsSL "$url/$name" -o "$tmp/$name"
  (cd "$tmp" && sha256sum -c checksum)
  mkdir -p "$tmp/node"
  tar -xJf "$tmp/$name" -C "$tmp/node" --strip-components=1
  "$tmp/node/bin/node" --version
  test ! -e /opt/ityouknow-node || { echo "Existing incompatible /opt/ityouknow-node: inspect manually" >&2; exit 1; }
  mv "$tmp/node" /opt/ityouknow-node
  rm -rf -- "$tmp"; trap - EXIT
fi
stage=service-install
echo "Installing webhook services..."
for u in ityouknow-webhook ityouknow-builder; do
  if ! id "$u" >/dev/null 2>&1; then
    useradd --system --user-group --home-dir "$base/work" --shell /usr/sbin/nologin "$u"
  fi
  test "$(id -u "$u")" -ne 0
done
install -d -m 0755 "$lib" "$base"
install -d -m 0750 -o root -g ityouknow-webhook /etc/ityouknow-webhook
install -d -m 0700 -o ityouknow-webhook -g ityouknow-webhook "$base/queue"
install -d -m 0700 -o ityouknow-builder -g ityouknow-builder "$base/work"
install -d -m 0700 -o root -g root "$base/state"
install -m 0640 -o root -g ityouknow-webhook "$src/secret" /etc/ityouknow-webhook/secret
install -m 0755 "$src/webhook/"{receiver.py,build.sh,worker.sh,poll.sh} "$lib/"
install -m 0755 "$src/server-deploy.sh" /usr/local/sbin/ityouknow-deploy
for f in "$src/webhook/"*.service "$src/webhook/"*.path "$src/webhook/"*.timer; do install -m 0644 "$f" /etc/systemd/system/; done
systemctl daemon-reload
systemctl enable ityouknow-webhook.service ityouknow-webhook-build.path
systemctl restart ityouknow-webhook.service
systemctl start ityouknow-webhook-build.path
systemctl enable --now ityouknow-webhook-poll.timer
# Add an exact-match route only to the confirmed personal blog HTTPS vhost.
stage=https-route
original=$(mktemp)
cp -p "$conf" "$original"
trap 'rc=$?; cp -p "$original" "$conf"; nginx -t && systemctl reload nginx || true; rm -f "$original"; exit "$rc"' EXIT
python3 "$src/webhook/configure-route.py" "$conf"
nginx -t
systemctl reload nginx
# Signed ping through HTTPS and rejection of an unsigned request.
python3 - <<'PY'
import hashlib,hmac,json,subprocess,time
from pathlib import Path
secret=Path('/etc/ityouknow-webhook/secret').read_bytes().strip()
body=json.dumps({'repository':{'full_name':'ityouknow/ityouknow'}}).encode()
sig='sha256='+hmac.new(secret,body,hashlib.sha256).hexdigest()
path='/__blog_deploy_webhook'
for label,url in [('listener','http://127.0.0.1:19216'),('HTTPS','https://www.ityouknow.com')]:
    for signature,expected in [(sig,'200'),('sha256=invalid','401')]:
        args=['curl','--noproxy','*','--resolve','www.ityouknow.com:443:127.0.0.1','-s','--max-time','3',
              '-H','X-GitHub-Event: ping','-H','Content-Type: application/json','-H','X-Hub-Signature-256: '+signature,
              '--data-binary','@-','-o','/dev/null','-w','%{http_code}',url+path]
        for attempt in range(10):
            result=subprocess.run(args,input=body,stdout=subprocess.PIPE)
            code=result.stdout.decode()
            if result.returncode==0 and code==expected:
                break
            time.sleep(1)
        else:
            raise SystemExit('%s check failed: expected %s, got %s, curl exit %d' % (label,expected,code,result.returncode))
        print('%s check passed: %s' % (label,code),flush=True)
PY
rm -f "$original"; trap - EXIT
echo "Webhook service installed; signed HTTPS ping passed (200), invalid signature rejected (401)."
