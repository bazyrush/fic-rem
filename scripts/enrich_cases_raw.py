"""Enrich cases_raw.json for any case missing Overview or Take-Home text and strip nav noise."""
import json
import os
import time
import requests
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_PATH = os.path.join(ROOT, "scripts", "raw", "cases_raw.json")
HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
BASE = "https://www.ficm.ac.uk"


def extract_text(soup):
    container = soup.select_one("main article") or soup.select_one("main .region-content") or soup.select_one("main")
    if not container:
        return ""
    for sel in ("nav", "footer", ".breadcrumb", ".block-ficm-related-content", "form", "script", "style"):
        for el in container.select(sel):
            el.decompose()
    lines = []
    for el in container.find_all(["h1", "h2", "h3", "h4", "p", "li"]):
        txt = " ".join(el.get_text(" ", strip=True).split())
        if txt and (not lines or lines[-1] != txt):
            lines.append(txt)
    return "\n".join(lines)


def main():
    raw = json.load(open(RAW_PATH, encoding="utf-8"))
    sess = requests.Session()
    for c in raw:
        # Remove unrelated site nav items accidentally captured
        for bad in ("ICM ARCP Guidance", "Combined Programme route to CCT"):
            c["subpages"].pop(bad, None)
        if bad_list := [s for s in c["sectionHeadings"] if s in ("ICM ARCP Guidance", "Combined Programme route to CCT")]:
            c["sectionHeadings"] = [s for s in c["sectionHeadings"] if s not in bad_list]

        # Fix #23 false (Part 2) from "sarscov2"
        if "sarscov2" in c["url"].lower() or "#23 " in c["pageTitle"]:
            c["caseNumber"] = "23"
            c["sortOrder"] = 23.0

        # Enrich #49 or any case with short/missing overview or 0 take-home subpages
        needs_enrich = (
            c["caseNumber"] in ("1", "4", "6", "48", "49", "51", "58", "63")
            or len(c["mainText"]) < 150
        )
        if needs_enrich:
            print(f"Enriching #{c['caseNumber']} ({c['url']})")
            r = sess.get(c["url"], headers=HEADERS, timeout=30)
            soup = BeautifulSoup(r.text, "html.parser")
            if len(c["mainText"]) < 150:
                c["mainText"] = extract_text(soup)
            # Find book navigation / in-this-section inside main only
            main_el = soup.select_one("main") or soup
            sub_links = []
            for a in main_el.find_all("a", href=True):
                href = a["href"]
                if href.startswith("/"):
                    href = BASE + href
                txt = " ".join(a.get_text(" ", strip=True).split())
                if (
                    "/documents/" in href.lower()
                    and txt
                    and txt not in ("ICM ARCP Guidance", "Combined Programme route to CCT", "Case of the Month Archive")
                    and "archive" not in txt.lower()
                ):
                    if not any(x["url"] == href for x in sub_links):
                        sub_links.append({"title": txt, "url": href})
            c["sectionHeadings"] = [x["title"] for x in sub_links]
            for sl in sub_links[:6]:
                if sl["title"] in c["subpages"] and len(c["subpages"][sl["title"]]) > 80:
                    continue
                time.sleep(0.2)
                sr = sess.get(sl["url"], headers=HEADERS, timeout=30)
                c["subpages"][sl["title"]] = extract_text(BeautifulSoup(sr.text, "html.parser"))

    raw.sort(key=lambda x: x["sortOrder"])
    with open(RAW_PATH, "w", encoding="utf-8") as f:
        json.dump(raw, f, indent=2, ensure_ascii=False)
    print("Enrichment complete. Total cases:", len(raw))


if __name__ == "__main__":
    main()
