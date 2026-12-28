"""Crawl a local build only. Output contains public route paths and checks, never response bodies."""
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit
from urllib.request import urlopen
from urllib.error import HTTPError
from xml.etree import ElementTree as ET
from collections import Counter
from time import monotonic

BASE = "https://www.futurephysicians.org"
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.info = dict(title="", description="", canonical="", headings=0,
                         missingAlt=0, dimensions=0, schemas=[], links=[], robots="", og="", twitter="")
        self.active = ""
        self.buf = ""
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        i = self.info
        if tag == "title" or (tag == "script" and a.get("type") == "application/ld+json"):
            self.active = tag
            self.buf = ""
        if tag == "meta":
            key = a.get("name",a.get("property"))
            if key in ("robots","description","og:url","twitter:title"):
                i[{"og:url":"og","twitter:title":"twitter"}.get(key,key)] = a.get("content","")
        if tag == "link" and a.get("rel") == "canonical":
            i["canonical"] = a.get("href","")
        if tag == "h1":
            i["headings"] += 1
        if tag == "img":
            i["missingAlt"] += int("alt" not in a)
            i["dimensions"] += int(not (a.get("width") and a.get("height")))
        if tag == "a" and a.get("href","").startswith("/") and not a["href"].startswith("//"):
            i["links"].append(urlsplit(a["href"]).path)
    def handle_data(self, data):
        if self.active:
            self.buf += data
    def handle_endtag(self, tag):
        if self.active != tag:
            return
        if tag == "title":
            self.info["title"] = self.buf
        else:
            graph = json.loads(self.buf)
            self.info["schemas"].extend(x.get("@type","unknown") for x in graph.get("@graph",[graph]))
        self.active = ""

def get(path):
    if not re.fullmatch(r"/[A-Za-z0-9_./?=&-]*",path) or "//" in path or ".." in path:
        raise ValueError("Invalid path")
    with urlopen("http://127.0.0.1:"+port+path, timeout=40) as r:
        return r.read().decode()

def paths(path):
    root=ET.fromstring(get(path))
    for elem in root:
        url=elem.findtext("{*}loc")
        assert url == BASE or url.startswith(BASE+"/")
        route=url[len(BASE):] or "/"
        if root.tag.endswith("sitemapindex"):
            yield from paths(route)
        else:
            yield route

def inspect(path):
    t=monotonic()
    p=Page()
    try:
        p.feed(get(path))
        info=p.info
        info["links"]=sorted(set(info["links"]))
        info["status"]=200
        info["ms"]=round(1000*(monotonic()-t))
        return path, info
    except HTTPError as err:
        return path, {"status":err.code,"links":[]}

if __name__=="__main__":
    port=sys.argv[1]
    assert port.isdigit() and 1024<int(port)<65536
    urls=list(paths("/sitemap.xml"))
    assert len(set(urls)) == len(urls) and "/opportunities" in urls
    with ThreadPoolExecutor(3) as pool:
        data=dict(pool.map(inspect,urls))
    links=Counter(link for item in data.values() for link in item["links"])
    page_count=(sum(path.startswith("/opportunities/") for path in urls)+11)//12
    for page in range(2,page_count+1):
        _,result=inspect("/opportunities?page="+str(page))
        links.update(result["links"])
    extra=sorted(set(links)-set(urls))
    missing={}
    for path,info in data.items():
        errors=[k for k in ["title","description","canonical","schemas","twitter"] if not info.get(k)]
        if info.get("headings")!=1: errors.append("heading")
        if info.get("missingAlt"): errors.append("alt")
        if "noindex" in info.get("robots",""): errors.append("noindex")
        if any(info.get(k,"").rstrip("/")!=(BASE+path).rstrip("/") for k in ("canonical","og")):errors.append("url")
        if errors:missing[path]=errors
    print("URLs",len(data),"issues",Counter(k for v in missing.values() for k in v),"non-sitemap destinations",extra[:22])
    for key in ("title","description","canonical"):
        print(key,"duplicate groups",sum(n>1 for n in Counter(i.get(key) for i in data.values()).values()))
    print("orphans including pagination",len(set(data)-set(links)))
    Path(sys.argv[2]).write_text(json.dumps(dict(pages=data,issues=missing,extra=extra,orphans=sorted(set(data)-set(links)))))
