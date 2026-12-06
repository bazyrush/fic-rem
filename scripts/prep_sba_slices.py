"""Create compact slices of cases + raw text for parallel SBA authoring subagents."""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, "scripts", "raw")
raw_cases = json.load(open(os.path.join(RAW_DIR, "cases_raw.json"), encoding="utf-8"))
mapped_cases = json.load(open(os.path.join(ROOT, "src", "data", "cases.json"), encoding="utf-8"))
syllabus = json.load(open(os.path.join(ROOT, "src", "data", "syllabus.json"), encoding="utf-8"))

raw_by_url = {c["url"]: c for c in raw_cases}

enriched = []
for mc in mapped_cases:
    rc = raw_by_url.get(mc["url"], {})
    sub_snips = {}
    for k, v in (rc.get("subpages") or {}).items():
        sub_snips[k] = v[:1400]
    enriched.append(
        {
            "caseId": mc["id"],
            "caseNumber": mc["caseNumber"],
            "title": mc["title"],
            "primaryTopicIds": mc["primaryTopicIds"],
            "secondaryTopicIds": mc["secondaryTopicIds"],
            "clinicalSummary": mc["clinicalSummary"],
            "keyTakeHomes": mc["keyTakeHomes"],
            "subpagesExcerpt": sub_snips,
        }
    )

slices = [
    ("slice_cases_1.json", enriched[0:23]),
    ("slice_cases_2.json", enriched[23:46]),
    ("slice_cases_3.json", enriched[46:]),
]
for fname, items in slices:
    with open(os.path.join(RAW_DIR, fname), "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2, ensure_ascii=False)
    print(f"Wrote {len(items)} cases to {fname}")

valid_topics = [
    {
        "id": t["id"],
        "domainId": t["domainId"],
        "title": t["title"],
        "frcaOverlap": t["frcaOverlap"],
        "examinerFlag": t["examinerFlag"],
        "examinerNote": t.get("examinerNote", ""),
    }
    for t in syllabus["topics"]
]
with open(os.path.join(RAW_DIR, "valid_topics.json"), "w", encoding="utf-8") as f:
    json.dump(valid_topics, f, indent=2, ensure_ascii=False)
print(f"Wrote {len(valid_topics)} topics to valid_topics.json")
