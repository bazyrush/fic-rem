"""Merge scripts/raw/sba_batch_*.json into src/data/questions.json."""
import glob
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, "scripts", "raw")
OUT_PATH = os.path.join(ROOT, "src", "data", "questions.json")


def main():
    files = sorted(glob.glob(os.path.join(RAW_DIR, "sba_batch_*.json")))
    all_q = []
    seen_ids = set()
    for fp in files:
        items = json.load(open(fp, encoding="utf-8"))
        print(f"Loaded {len(items)} from {os.path.basename(fp)}")
        for q in items:
            if q["id"] in seen_ids:
                raise ValueError(f"Duplicate SBA id: {q['id']}")
            seen_ids.add(q["id"])
            all_q.append(q)

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(all_q, f, indent=2, ensure_ascii=False)

    shorts = sum(1 for q in all_q if q["type"] == "short")
    longs = sum(1 for q in all_q if q["type"] == "long")
    print(f"Merged {len(all_q)} SBAs ({shorts} short 1-mark, {longs} long 2-mark) -> {OUT_PATH}")


if __name__ == "__main__":
    main()
