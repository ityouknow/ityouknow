"""Insert the webhook location inside the blog's explicit TLS server block."""
import re
import sys
from pathlib import Path

ROUTE = """    location = /__blog_deploy_webhook {
        proxy_pass http://127.0.0.1:19216;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        client_max_body_size 5m;
        proxy_read_timeout 15s;
    }
"""
TOKEN = re.compile(r"""\#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?:\\.|\$\{[^}]*\}|[^\s{};\#"'\\])+|[{};]""")


def configure(source):
    stack, matches, words = [], [], []
    for match in TOKEN.finditer(source):
        token = match.group()
        if token.startswith("#"):
            continue
        if token == "{":
            stack.append((words, match.end(), []))
        elif token == "}":
            header, offset, directives = stack.pop()
            if header == ["server"]:
                names = [w for d in directives if d[:1] == ["server_name"] for w in d[1:]]
                listeners = [d for d in directives if d[:1] == ["listen"]]
                if "www.ityouknow.com" in names and any(re.search(r"(?:^|:)443$", d[1]) for d in listeners if len(d)>1):
                    matches.append((offset, match.start()))
        elif token == ";":
            if stack:
                stack[-1][2].append(words)
        else:
            words.append(token.strip("\"'"))
            continue
        words = []
    if len(matches) != 1:
        raise ValueError("Expected one explicit www.ityouknow.com:443 server in blog config; found %d" % len(matches))
    start, end = matches[0]
    section = source[start:end]
    if ROUTE.strip() in section:
        return source
    if "/__blog_deploy_webhook" in section:
        raise ValueError("Existing webhook location needs inspection")
    return source[:start] + "\n" + ROUTE + source[start:]


if __name__ == "__main__":
    path = Path(sys.argv[1])
    path.write_text(configure(path.read_text()))
