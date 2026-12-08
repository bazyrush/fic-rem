"""
Merge the 4 clinical audit batches (scripts/audit_batch_1..4.json) onto src/data/questions.json,
asserting 100% immutability of all original question fields across all 208 SBAs.
"""
import collections
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUESTIONS_PATH = os.path.join(ROOT, "src", "data", "questions.json")

IMMUTABLE_FIELDS = [
    "id",
    "type",
    "marks",
    "stem",
    "clinicalData",
    "leadIn",
    "options",
    "correctOption",
    "keyTakeaway",
    "explanation",
    "distractorExplanations",
    "topicIds",
    "sourceCaseId",
    "examinerFlag",
    "provenance",
]
VALID_TIERS = {"core", "standard", "challenging"}


def main():
    with open(QUESTIONS_PATH, encoding="utf-8") as f:
        original = json.load(f)

    assert len(original) == 208, f"Expected 208 original questions, got {len(original)}"

    audit = {}
    for i in range(1, 5):
        batch_path = os.path.join(ROOT, "scripts", f"audit_batch_{i}.json")
        with open(batch_path, encoding="utf-8") as f:
            batch = json.load(f)
        for qid, val in batch.items():
            assert qid not in audit, f"Duplicate audit ID: {qid}"
            tier = val.get("difficulty")
            rat = str(val.get("difficultyRationale", "")).strip()
            assert tier in VALID_TIERS, f"Invalid difficulty '{tier}' for {qid}"
            assert rat, f"Empty difficultyRationale for {qid}"
            audit[qid] = {"difficulty": tier, "difficultyRationale": rat}

    orig_ids = [q["id"] for q in original]
    assert set(audit.keys()) == set(orig_ids), "Audit keys do not match questions.json IDs"

    # Snapshot original immutable fields
    snapshots = {q["id"]: {k: q.get(k) for k in IMMUTABLE_FIELDS} for q in original}

    updated = []
    for q in original:
        new_q = dict(q)
        grade = audit[q["id"]]
        new_q["difficulty"] = grade["difficulty"]
        new_q["difficultyRationale"] = grade["difficultyRationale"]
        # Assert bit-for-bit field equality
        for k in IMMUTABLE_FIELDS:
            assert new_q.get(k) == snapshots[q["id"]][k], f"Field '{k}' mutated on {q['id']}"
        updated.append(new_q)

    with open(QUESTIONS_PATH, "w", encoding="utf-8") as f:
        json.dump(updated, f, indent=2, ensure_ascii=False)
        f.write("\n")

    counts = collections.Counter(q["difficulty"] for q in updated)
    print(f"Merged difficulty grades onto {len(updated)} SBAs (100% immutability asserted).")
    print("Tier breakdown:", dict(sorted(counts.items())))


if __name__ == "__main__":
    main()
