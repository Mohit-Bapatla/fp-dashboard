"""Operator-only production sitemap change detector. No live submissions by default."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import time
from xml.etree import ElementTree as ET

HOST = "www.futurephysicians.org"
BASE = "https://" + HOST
KEY = BASE + "/indexnow-key.txt"
ALLOWED = re.compile(r"/(?:about|accessibility|chapters|contact|events(?:/global-healthcare-seminar-2025)?|faq|impact|partners|privacy|programs|students|sponsors|support|terms|opportunities/guides/[a-z0-9-]{1,100}|(?:opportunities|resources|explore)(?:/[a-zA-Z0-9_-]{1,128})?)?")

def allowed(url):
    return url in (BASE, BASE+"/") or (url.startswith(BASE+"/") and ALLOWED.fullmatch(url[len(BASE):]) is not None)

def request(url, payload=None):
    # No redirects, retries, user curl config or credentials.
    args = ["curl", "-q", "--proto", "=https", "-sS", "--max-time", "25",
            "--max-filesize", "12000000", "-w", "\n%{http_code}", url]
    if payload:
        args += ["-H", "Content-Type: application/json", "--data-binary", "@-"]
    data = subprocess.run(args, input=payload, stdout=subprocess.PIPE, check=True).stdout
    body, code = data.rsplit(b"\n", 1)
    return int(code), body

def manifest(url=BASE+"/sitemap.xml"):
    code, body = request(url)
    if code != 200 or b"<!DOCTYPE" in body.upper():
        raise ValueError("Unavailable or invalid sitemap")
    tree = ET.fromstring(body)
    result = {}
    if tree.tag.endswith("}sitemapindex") and url == BASE+"/sitemap.xml":
        for node in tree:
            loc = node.findtext("{*}loc", "")
            if not re.fullmatch(re.escape(BASE)+r"/sitemaps/(?:pages|opportunities-[1-9]\d{0,4})\.xml", loc):
                raise ValueError("Unexpected shard")
            result.update(manifest(loc))
    elif tree.tag.endswith("}urlset"):
        for node in tree:
            loc = node.findtext("{*}loc", "")
            if not allowed(loc) or loc in result:
                raise ValueError("Invalid or duplicate location")
            result[loc] = node.findtext("{*}lastmod", "")
    if not result:
        raise ValueError("Empty sitemap")
    return result

def delta(old, current):
    return sorted(url for url in old.keys() | current.keys()
                  if allowed(url) and old.get(url) != current.get(url))

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("state", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--initialize", action="store_true")
    mode.add_argument("--submit", action="store_true")
    opts = parser.parse_args()
    if os.getenv("VERCEL_ENV") not in (None, "production"):
        raise SystemExit("Preview and development disabled")
    state = opts.state
    current = manifest()
    if BASE+"/opportunities" not in current or not any(k.startswith(BASE+"/opportunities/") for k in current):
        raise SystemExit("Incomplete directory")
    if opts.initialize:
        with state.open("x") as f:
            json.dump(current, f)
        print("Baseline saved", len(current))
        return
    old = json.loads(state.read_text())
    changes = delta(old, current)
    print("Changed", len(changes))
    if not opts.submit or not changes:
        return
    if os.getenv("INDEXNOW_AUTHORIZED") != HOST or os.getenv("VERCEL_ENV") != "production":
        raise SystemExit("Operator approval required")
    code, key = request(KEY)
    if code != 200 or not re.fullmatch(rb"[A-Za-z0-9-]{8,128}", key):
        raise SystemExit("Missing production key")
    if len(old.keys()-current.keys()) > max(10, len(old)//10):
        raise SystemExit("Large removal, check sitemap health")
    lock = state.with_suffix(".indexnow.lock")
    with lock.open("x") as f:
        f.write(str(os.getpid()))
    try:
        if json.loads(state.read_text()) != old:
            raise SystemExit("State changed")
        for start in range(0,len(changes),100):
            batch = []
            for url in changes[start:start+100]:
                status, _ = request(url)
                if status in ((200,) if url in current else (404,410)):
                    batch.append(url)
                time.sleep(1)
            if not batch:
                continue
            payload = dict(host=HOST,key=key.decode(),keyLocation=KEY,urlList=batch)
            code, _ = request("https://api.indexnow.org/indexnow", json.dumps(payload).encode())
            print("Submitted", len(batch), "HTTP", code)
            if code not in (200,202):
                raise SystemExit("Submission stopped, review status before retry")
            for url in batch:
                if url in current:
                    old[url] = current[url]
                else:
                    old.pop(url,None)
            tmp = state.with_suffix(".indexnow.new")
            with tmp.open("x") as f:
                json.dump(old,f)
            tmp.replace(state)
    finally:
        lock.unlink()

if __name__ == "__main__":
    main()
