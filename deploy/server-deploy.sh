#!/bin/bash
# Root-owned activation script installed once by install-webhook.sh.
set -euo pipefail
umask 022
cmd=${SSH_ORIGINAL_COMMAND:-}
if [[ ! "$cmd" =~ ^deploy\ ([0-9a-f]{40})$ ]]; then
  echo 'Only a pinned blog deployment is allowed.' >&2
  exit 2
fi
sha=${BASH_REMATCH[1]}
conf=/etc/nginx/conf.d/ityouknow-https.conf
test -f "$conf"
grep -q 'www.ityouknow.com' "$conf"
exec 9>/var/lock/ityouknow-ci-deploy.lock
flock -n 9 || { echo 'Another blog deployment is running' >&2; exit 1; }

oldroot=$(python3 - "$conf" <<'PY'
import re,sys
from pathlib import Path
s=Path(sys.argv[1]).read_text()
roots=re.findall(r'(?m)^\s*root\s+(/usr/share/nginx/ityouknow[^;\s]*)\s*;', s)
if len(roots)!=1: raise SystemExit('Unexpected or ambiguous blog Nginx root')
print(roots[0])
PY
)
test -s "$oldroot/index.html"
mapfile=$(grep -lF 'map $blog_legacy_key $blog_legacy_target {' /etc/nginx/conf.d/ityouknow*.conf || true)
test -n "$mapfile" && test -f "$mapfile" && test "$mapfile" != "$conf"
nginx -t

stage=$(mktemp -d /usr/share/nginx/.ityouknow-ci-stage.XXXXXX)
site="/usr/share/nginx/ityouknow-ci-${sha:0:12}-$(date +%Y%m%d%H%M%S)-${stage##*.}"
switched=0
complete=0
rollback() {
  rc=$?
  if [ "$switched" -eq 1 ] && [ "$complete" -ne 1 ]; then
    cp -p "$stage/old.conf" "$conf"
    cp -p "$stage/old-map.conf" "$mapfile"
    nginx -t && systemctl reload nginx || true
    echo 'Deployment failed; previous blog configuration restored.' >&2
  fi
  if [ "$complete" -ne 1 ]; then
    rm -rf -- "$site"
  fi
  rm -rf -- "$stage"
  exit "$rc"
}
trap rollback EXIT

# Validate a static-only archive before extracting it as root.
cat > "$stage/release.tar.gz"
python3 - "$stage/release.tar.gz" <<'PY'
import sys,tarfile
from pathlib import PurePosixPath
with tarfile.open(sys.argv[1], 'r:gz') as t:
    count=total=0
    for m in t:
        p=PurePosixPath(m.name)
        if p.is_absolute() or '..' in p.parts or not p.parts:
            raise SystemExit('Unsafe archive path')
        if p.parts[0] not in ('out','legacy.conf','checksums.txt') or (p.parts[0]!='out' and len(p.parts)!=1):
            raise SystemExit('Unexpected archive entry')
        if not (m.isfile() or m.isdir()):
            raise SystemExit('Archive must contain only files and directories')
        count+=1; total+=m.size
        if count>100000 or total>6*1024**3: raise SystemExit('Archive limits exceeded')
PY
tar -xzf "$stage/release.tar.gz" --no-same-owner --no-same-permissions -C "$stage"
rm -f "$stage/release.tar.gz"
test -s "$stage/out/index.html" && test -s "$stage/out/search-index.json"
# Accept only the four expected checksums and the generated legacy map's restricted syntax.
python3 - "$stage" <<'PY'
import re,sys
from pathlib import Path
d=Path(sys.argv[1])
checks=(d/'checksums.txt').read_text().splitlines()
expected={'index.html','search-index.json','sitemap.xml','rss.xml'}
names=set()
for line in checks:
    m=re.fullmatch(r'[0-9a-f]{64}  ([a-z.-]+)',line)
    if not m or m[1] not in expected: raise SystemExit('Invalid checksum manifest')
    names.add(m[1])
if names!=expected or len(checks)!=len(expected): raise SystemExit('Incomplete checksum manifest')
lines=(d/'legacy.conf').read_text().splitlines()
header=['map_hash_bucket_size 1024;', 'map $uri $blog_legacy_key {', '  default "";',
        '  "~^/[^/]+(?<blog_old_article>/[0-9]{4}/[0-9]{2}/[0-9]{2}/[^/]+)\\.html$" $blog_old_article;',
        '}', 'map $blog_legacy_key $blog_legacy_target {', '  default "";']
if lines[:7]!=header or lines[-1]!='}': raise SystemExit('Invalid legacy map header')
for line in lines[7:-1]:
    if not re.fullmatch(r'  "(?:[^"\\]|\\.)*" "(?:[^"\\]|\\.)*";',line): raise SystemExit('Invalid legacy map rule')
PY
(cd "$stage/out" && sha256sum -c "$stage/checksums.txt")
# Preserve the previous release and switch only this blog's configuration.
mv "$stage/out" "$site"
find "$site" -type d -exec chmod 755 {} +
find "$site" -type f -exec chmod 644 {} +
cp -p "$conf" "$stage/old.conf"
cp -p "$mapfile" "$stage/old-map.conf"
python3 - "$conf" "$oldroot" "$site" "$stage/new.conf" <<'PY'
import re,sys
from pathlib import Path
conf,old,new,out=sys.argv[1:]
text=Path(conf).read_text()
pattern=r'(?m)^(\s*root\s+)'+re.escape(old)+r'(\s*;)'
text,n=re.subn(pattern,lambda m:m[1]+new+m[2],text)
if n!=1: raise SystemExit('Blog root changed during deploy')
Path(out).write_text(text)
PY
switched=1
cp "$stage/new.conf" "$conf"
cp "$stage/legacy.conf" "$mapfile"
nginx -t
systemctl reload nginx
# Verify that the running HTTPS vhost serves this exact release.
base=https://www.ityouknow.com
check_live() {
  local path=$1 expected=${2:-} attempt status
  for attempt in 1 2 3 4 5; do
    if status=$(curl -q --noproxy '*' --http1.1 --resolve www.ityouknow.com:443:127.0.0.1 \
      -fsS --connect-timeout 3 --max-time 10 -o "$stage/live" -w '%{http_code}' "$base$path") &&
      [[ "$status" == 200 ]] &&
      { [[ -z "$expected" ]] || cmp -s "$stage/live" "$site/$expected"; }; then
      return 0
    fi
    echo "Blog release check failed: $path HTTP $status ($attempt/5)" >&2
    if (( attempt < 5 )); then sleep 1; fi
  done
  return 1
}
check_live / index.html
for file in search-index.json sitemap.xml rss.xml; do
  check_live "/$file" "$file"
done
for url in /about /archives; do
  check_live "$url"
done
python3 - "$site/search-index.json" <<'PY' > "$stage/sample-paths.txt"
import json,sys
from urllib.parse import quote,unquote
with open(sys.argv[1]) as f:
    for row in json.load(f)[:5]:
        print(quote(unquote(row['href']),safe='/'))
PY
while IFS= read -r url; do
  check_live "$url"
done < "$stage/sample-paths.txt"
complete=1
echo "Deployed $sha to $site"
# Keep the active release and immediately previous site; prune only CI-owned releases.
for d in /usr/share/nginx/ityouknow-ci-*; do
  [ -d "$d" ] || continue
  [ "$d" = "$site" ] && continue
  [ "$d" = "$oldroot" ] && continue
  if [[ "$(basename "$d")" =~ ^ityouknow-ci-[0-9a-f]{12}-[0-9]{14}-[A-Za-z0-9]+$ ]]; then
    rm -rf -- "$d"
  fi
done
