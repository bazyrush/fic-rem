"""
Append the 61 new higher-difficulty SBAs (scripts/hd_batch_a..d.json) onto src/data/questions.json
for a total of 269 SBAs, asserting all 208 original audited SBAs remain untouched.
"""
import collections
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUESTIONS_PATH = os.path.join(ROOT, "src", "data", "questions.json")


def main():
    with open(QUESTIONS_PATH, encoding="utf-8") as f:
        existing = json.load(f)

    # Guard against re-running on already-merged file: strip any previous sba-hd-* if present,
    # or assert exact 208 baseline first.
    assert len(existing) == 208, f"Expected 208 audited baseline questions, found {len(existing)}"
    orig_snapshot = json.dumps(existing, ensure_ascii=False, sort_keys=True)

    new_items = []
    seen_ids = {q["id"] for q in existing}
    for tag in ("a", "b", "c", "d"):
        path = os.path.join(ROOT, "scripts", f"hd_batch_{tag}.json")
        with open(path, encoding="utf-8") as f:
            batch = json.load(f)
        for item in batch:
            qid = item["id"]
            assert qid not in seen_ids, f"Duplicate ID during merge: {qid}"
            seen_ids.add(qid)
            new_items.append(item)

    assert len(new_items) == 61, f"Expected 61 new high-difficulty SBAs, found {len(new_items)}"

    merged = existing + new_items
    assert json.dumps(merged[:208], ensure_ascii=False, sort_keys=True) == orig_snapshot, (
        "Original 208 SBAs mutated unexpectedly!"
    )

    with open(QUESTIONS_PATH, "w", encoding="utf-8") as f:
        json.dump(merged, f, indent=2, ensure_ascii=False)
        f.write("\n")

    tiers = collections.Counter(q["difficulty"] for q in merged)
    types = collections.Counter(q["type"] for q in merged)
    print(f"Merged cleanly: {len(merged)} total SBAs (208 original + {len(new_items)} new).")
    print("Difficulty distribution:", dict(sorted(tiers.items())))
    print("Type distribution:", dict(sorted(types.items())))


if __name__ == "__main__":
    main()
