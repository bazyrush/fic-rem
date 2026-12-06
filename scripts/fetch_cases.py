"""
Fetch and extract EVERY published FICM Case of the Month from:
https://www.ficm.ac.uk/ficmlearningcaseofthemonth/case-of-the-month-archive
Saves full raw scraped text into scripts/raw/cases_raw.json.
"""
import json
import os
import re
import time
import requests
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, "scripts", "raw")
os.makedirs(RAW_DIR, exist_ok=True)
OUT_RAW = os.path.join(RAW_DIR, "cases_raw.json")

BASE = "https://www.ficm.ac.uk"
ARCHIVE_URL = f"{BASE}/ficmlearningcaseofthemonth/case-of-the-month-archive"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
}


def get_soup(url: str, session: requests.Session) -> BeautifulSoup:
    for attempt in range(3):
        try:
            r = session.get(url, headers=HEADERS, timeout=30)
            r.raise_for_status()
            return BeautifulSoup(r.text, "html.parser")
        except Exception as e:
            if attempt == 2:
                raise
            time.sleep(1.0 + attempt)
    raise RuntimeError(f"Failed to fetch {url}")


def norm_url(href: str) -> str:
    href = href.strip()
    if href.startswith("/"):
        return BASE + href
    return href


def parse_case_number(text: str, url: str):
    # Match "#67" or "#45 ... - 1" / "part-1"
    m = re.search(r"#\s*(\d+)", text)
    if not m:
        m = re.search(r"case-of-the-month-(\d+)", url.lower())
    if not m:
        return None, 999.0
    num = int(m.group(1))
    # Handle Part 1 / Part 2 (e.g. Case #45 Major Obstetric Haemorrhage - 1 / - 2)
    part_m = re.search(r"(?:part[-\s]*(\d+)|-\s*(\d+)\s*$)", text.lower())
    if not part_m:
        part_m = re.search(r"part-(\d+)", url.lower())
    if part_m:
        part = int(part_m.group(1) or part_m.group(2))
        return f"{num} (Part {part})", float(f"{num}.{part}")
    return str(num), float(num)


def extract_main_text(soup: BeautifulSoup) -> str:
    # FICM Drupal site puts article content inside main / .region-content / article
    container = (
        soup.select_one("main article")
        or soup.select_one("main .region-content")
        or soup.select_one("main")
        or soup.body
    )
    if not container:
        return ""
    # Clone/remove nav, footer, aside, breadcrumb
    for sel in ("nav", "footer", ".breadcrumb", ".block-ficm-related-content", "form", "script", "style"):
        for el in container.select(sel):
            el.decompose()
    lines = []
    for el in container.find_all(["h1", "h2", "h3", "h4", "p", "li"]):
        txt = " ".join(el.get_text(" ", strip=True).split())
        if txt:
            lines.append(txt)
    # Deduplicate adjacent identical lines
    out = []
    for ln in lines:
        if not out or out[-1] != ln:
            out.append(ln)
    return "\n".join(out)


def extract_case_links_from_archive(soup: BeautifulSoup):
    links = {}
    main = soup.select_one("main") or soup
    for a in main.find_all("a", href=True):
        href = norm_url(a["href"])
        txt = " ".join(a.get_text(" ", strip=True).split())
        if not txt or "case-of-the-month" not in href.lower():
            continue
        if href.rstrip("/") == ARCHIVE_URL.rstrip("/") or href.rstrip("/") == f"{BASE}/ficmlearning/case-of-the-month":
            continue
        if "/documents/" not in href.lower():
            continue
        # Prefer heading text if link wraps an h5
        if href not in links or len(txt) > len(links[href]):
            links[href] = txt
    return links


def scrape_single_case(url: str, link_title: str, session: requests.Session) -> dict:
    soup = get_soup(url, session)
    h1 = soup.select_one("main h1") or soup.select_one("h1")
    page_title = " ".join(h1.get_text(" ", strip=True).split()) if h1 else link_title

    case_num_str, sort_order = parse_case_number(page_title + " " + link_title, url)

    # Extract "In this section" links
    section_links = []
    for heading in soup.find_all(["h2", "h3", "h4", "div", "p"]):
        if "in this section" in heading.get_text(" ", strip=True).lower():
            parent = heading.parent
            if parent:
                for a in parent.find_all("a", href=True):
                    shref = norm_url(a["href"])
                    stitle = " ".join(a.get_text(" ", strip=True).split())
                    if stitle and "/documents/" in shref.lower():
                        if not any(x["url"] == shref for x in section_links):
                            section_links.append({"title": stitle, "url": shref})
            if section_links:
                break

    # Extract publish date and authors from full text
    main_text = extract_main_text(soup)
    pub_m = re.search(r"Published\s+(\d{1,2}/\d{1,2}/\d{4})", main_text)
    pub_date = pub_m.group(1) if pub_m else ""

    auth_m = re.search(r"Authors?:\s*(.+)", main_text)
    authors = auth_m.group(1).strip() if auth_m else ""

    kw_m = re.search(r"Keywords?:\s*(.+)", main_text)
    keywords = [k.strip() for k in re.split(r"[,;]", kw_m.group(1)) if k.strip()] if kw_m else []

    # Fetch key sub-pages: Overview (if separate), Key take-home messages, and up to 2 clinical Q/discussion pages
    subpages_content = {}
    targets = []
    for sl in section_links:
        tl = sl["title"].lower()
        if any(k in tl for k in ("overview", "take home", "take-home", "key message", "key point", "summary")):
            targets.append(sl)
    # Also grab first 2 non-reference discussion pages if few targets or to enrich content
    disc_added = 0
    for sl in section_links:
        tl = sl["title"].lower()
        if sl not in targets and not any(k in tl for k in ("reference", "further reading", "archive")):
            if disc_added < 2:
                targets.append(sl)
                disc_added += 1

    for sl in targets:
        if sl["url"] == url:
            subpages_content[sl["title"]] = main_text
            continue
        time.sleep(0.2)
        try:
            ssoup = get_soup(sl["url"], session)
            subpages_content[sl["title"]] = extract_main_text(ssoup)
        except Exception as e:
            subpages_content[sl["title"]] = f"[Fetch error: {e}]"

    # Re-check keywords / authors inside Overview subpage if missing
    overview_txt = main_text
    for k, v in subpages_content.items():
        if "overview" in k.lower():
            overview_txt = v
            break
    if not keywords:
        kw_m2 = re.search(r"Keywords?:\s*(.+)", overview_txt)
        if kw_m2:
            keywords = [k.strip() for k in re.split(r"[,;]", kw_m2.group(1)) if k.strip()]
    if not authors:
        auth_m2 = re.search(r"Authors?:\s*(.+)", overview_txt)
        if auth_m2:
            authors = auth_m2.group(1).strip()

    return {
        "caseNumber": case_num_str,
        "sortOrder": sort_order,
        "pageTitle": page_title,
        "linkTitle": link_title,
        "url": url,
        "publishDate": pub_date,
        "authors": authors,
        "keywords": keywords,
        "sectionHeadings": [s["title"] for s in section_links],
        "mainText": main_text,
        "subpages": subpages_content,
    }


def main():
    session = requests.Session()
    print(f"Fetching archive: {ARCHIVE_URL}")
    archive_soup = get_soup(ARCHIVE_URL, session)
    links = extract_case_links_from_archive(archive_soup)
    print(f"Found {len(links)} case URLs on archive page.")

    # Check if there are additional pages (?page=1 etc.)
    for p in range(1, 5):
        pager = archive_soup.select_one(f'a[href*="page={p}"]')
        if pager:
            purl = f"{ARCHIVE_URL}?page={p}"
            print(f"Fetching archive page {p}: {purl}")
            psoup = get_soup(purl, session)
            more = extract_case_links_from_archive(psoup)
            links.update(more)
            print(f"  Total unique case URLs now: {len(links)}")

    results = []
    for idx, (url, title) in enumerate(links.items(), 1):
        print(f"[{idx}/{len(links)}] Scraping {title[:55]} -> {url}")
        try:
            item = scrape_single_case(url, title, session)
            results.append(item)
        except Exception as e:
            print(f"  ERROR scraping {url}: {e}")
        time.sleep(0.2)

    results.sort(key=lambda x: x["sortOrder"])
    with open(OUT_RAW, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    print(f"\nSaved {len(results)} scraped cases to {OUT_RAW}")
    nums = [r["caseNumber"] for r in results]
    print("Case numbers found:", nums)


if __name__ == "__main__":
    main()
