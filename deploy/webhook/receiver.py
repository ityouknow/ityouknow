#!/usr/bin/env python3
"""Authenticate GitHub pushes and hand off work without running shell commands."""
import hashlib
import hmac
import json
import os
import re
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ENDPOINT = "/__blog_deploy_webhook"
REPO = "ityouknow/ityouknow"
LIMIT = 5 * 1024 * 1024

def validate(body, signature, event, secret):
    expected = "sha256=" + hmac.new(secret, body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature or ""):
        return 401, "invalid signature", None
    try:
        data = json.loads(body)
        if not isinstance(data, dict):
            raise ValueError()
        repo = data.get("repository", {})
        if not isinstance(repo, dict) or repo.get("full_name") != REPO:
            return 403, "unexpected repository", None
        if event == "ping":
            return 200, "pong", None
        if event != "push" or data.get("ref") != "refs/heads/master" or data.get("deleted"):
            return 200, "ignored", None
        sha = data.get("after")
        if not isinstance(sha, str) or not re.fullmatch(r"[0-9a-f]{40}", sha) or sha == "0" * 40:
            return 400, "invalid commit", None
        return 202, "queued", sha
    except (ValueError, UnicodeError):
        return 400, "invalid JSON", None

def enqueue(queue, sha):
    # Atomic replacement coalesces bursts; the worker builds current master.
    with tempfile.NamedTemporaryFile(mode="w", dir=queue, prefix=".push-", delete=False) as f:
        f.write(sha + "\n")
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, queue / "pending")

class Handler(BaseHTTPRequestHandler):
    def reply(self, status, message):
        data = (message + "\n").encode()
        self.send_response(status)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != ENDPOINT:
            return self.reply(404, "not found")
        try:
            length = int(self.headers.get("Content-Length", "-1"))
        except ValueError:
            return self.reply(400, "invalid length")
        if not 0 <= length <= LIMIT:
            return self.reply(413, "invalid length")
        self.connection.settimeout(10)
        body = self.rfile.read(length)
        status, message, sha = validate(body, self.headers.get("X-Hub-Signature-256"),
                                        self.headers.get("X-GitHub-Event"), self.server.secret)
        if sha:
            try:
                enqueue(self.server.queue, sha)
            except OSError:
                return self.reply(503, "queue unavailable")
        self.reply(status, message)

if __name__ == "__main__":
    secret = Path("/etc/ityouknow-webhook/secret").read_bytes().strip()
    if len(secret) < 32:
        raise SystemExit("Webhook secret is missing or too short")
    server = ThreadingHTTPServer(("127.0.0.1", 19216), Handler)
    server.secret = secret
    server.queue = Path("/var/lib/ityouknow-webhook/queue")
    server.serve_forever()
