"""
Strict validation suite for src/data/syllabus.json, src/data/cases.json, and src/data/questions.json.
Exits 0 only if all integrity checks pass.
"""
import collections
import json
import os
import re
import statistics
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "src", "data")

VALID_OPTS = {"A", "B", "C", "D", "E"}
VALID_FRCA = {"ficm-unique", "partial", "high-frca"}
VALID_DIFFICULTIES = {"core", "standard", "challenging"}
ABS_GIVEAWAY_RE = re.compile(
    r"\b(always|never|absolutely|exclusively|solely|routinely cures|completely eliminates|strictly contraindicated)\b",
    re.I,
)


def main():
    errors = []

    syllabus = json.load(open(os.path.join(DATA_DIR, "syllabus.json"), encoding="utf-8"))
    cases = json.load(open(os.path.join(DATA_DIR, "cases.json"), encoding="utf-8"))
    questions = json.load(open(os.path.join(DATA_DIR, "questions.json"), encoding="utf-8"))

    # 1. Syllabus checks
    domains = syllabus.get("domains", [])
    topics = syllabus.get("topics", [])
    hillos = syllabus.get("hillos", [])
    if len(domains) != 13:
        errors.append(f"Expected 13 domains (12 + BS), found {len(domains)}")
    if len(hillos) != 14:
        errors.append(f"Expected 14 HiLLOs, found {len(hillos)}")
    if len(topics) < 100:
        errors.append(f"Expected >= 100 syllabus topics, found {len(topics)}")

    topic_ids = {t["id"] for t in topics}
    if len(topic_ids) != len(topics):
        errors.append("Duplicate topic IDs in syllabus.json")
    for t in topics:
        if t.get("frcaOverlap") not in VALID_FRCA:
            errors.append(f"Invalid frcaOverlap on topic {t['id']}")
        if not t.get("subtopics"):
            errors.append(f"Empty subtopics on topic {t['id']}")

    # 2. Case checks
    if len(cases) < 65:
        errors.append(f"Expected >= 65 cases, found {len(cases)}")
    case_ids = {c["id"] for c in cases}
    if len(case_ids) != len(cases):
        errors.append("Duplicate case IDs in cases.json")

    for c in cases:
        if not str(c.get("url", "")).startswith("https://www.ficm.ac.uk/"):
            errors.append(f"Invalid FICM URL on case {c['id']}: {c.get('url')}")
        if not c.get("clinicalSummary"):
            errors.append(f"Missing clinicalSummary on case {c['id']}")
        if not c.get("keyTakeHomes"):
            errors.append(f"Missing keyTakeHomes on case {c['id']}")
        if not c.get("primaryTopicIds"):
            errors.append(f"Missing primaryTopicIds on case {c['id']}")
        for tid in c.get("primaryTopicIds", []) + c.get("secondaryTopicIds", []):
            if tid not in topic_ids:
                errors.append(f"Case {c['id']} references invalid topicId '{tid}'")

    # 3. SBA Question checks
    if len(questions) != 269:
        errors.append(f"Expected 269 SBAs, found {len(questions)}")
    q_ids = set()
    case_sba_counts = {cid: 0 for cid in case_ids}
    covered_by_sba = set()
    opt_dist = {k: 0 for k in VALID_OPTS}
    diff_dist = collections.Counter()
    hd_diff_dist = collections.Counter()

    for q in questions:
        qid = q.get("id", "<missing>")
        if qid in q_ids:
            errors.append(f"Duplicate question ID: {qid}")
        q_ids.add(qid)

        qtype = q.get("type")
        marks = q.get("marks")
        if qtype == "short" and marks != 1:
            errors.append(f"{qid}: short SBA must have marks=1")
        elif qtype == "long" and marks != 2:
            errors.append(f"{qid}: long SBA must have marks=2")
        elif qtype not in ("short", "long"):
            errors.append(f"{qid}: invalid type '{qtype}'")

        opts = q.get("options", {})
        if set(opts.keys()) != VALID_OPTS:
            errors.append(f"{qid}: options must have exact keys A-E, got {list(opts.keys())}")
        for k, v in opts.items():
            if not str(v).strip():
                errors.append(f"{qid}: empty option {k}")

        corr = q.get("correctOption")
        if corr not in VALID_OPTS:
            errors.append(f"{qid}: invalid correctOption '{corr}'")
        else:
            opt_dist[corr] += 1

        if not str(q.get("stem", "")).strip() or not str(q.get("leadIn", "")).strip():
            errors.append(f"{qid}: missing stem or leadIn")
        if not str(q.get("keyTakeaway", "")).strip() or not str(q.get("explanation", "")).strip():
            errors.append(f"{qid}: missing keyTakeaway or explanation")

        d_exp = q.get("distractorExplanations", {})
        expected_wrong = VALID_OPTS - {corr}
        if not expected_wrong.issubset(set(d_exp.keys())):
            errors.append(f"{qid}: missing distractorExplanations for {expected_wrong - set(d_exp.keys())}")
        for wk in expected_wrong:
            if wk in d_exp and not str(d_exp[wk]).strip():
                errors.append(f"{qid}: empty distractorExplanation for {wk}")

        tids = q.get("topicIds", [])
        if not tids:
            errors.append(f"{qid}: empty topicIds")
        for tid in tids:
            if tid not in topic_ids:
                errors.append(f"{qid}: invalid topicId '{tid}'")
            else:
                covered_by_sba.add(tid)

        scid = q.get("sourceCaseId")
        if scid is not None:
            if scid not in case_ids:
                errors.append(f"{qid}: invalid sourceCaseId '{scid}'")
            else:
                case_sba_counts[scid] += 1

        diff = q.get("difficulty")
        if diff not in VALID_DIFFICULTIES:
            errors.append(f"{qid}: invalid difficulty '{diff}'")
        else:
            diff_dist[diff] += 1
            if qid.startswith("sba-hd-"):
                hd_diff_dist[diff] += 1

        if qid.startswith("sba-hd-") and set(opts.keys()) == VALID_OPTS and corr in VALID_OPTS:
            corr_words = len(str(opts[corr]).split())
            dist_mean = statistics.mean(len(str(v).split()) for k, v in opts.items() if k != corr)
            ratio = corr_words / max(1, dist_mean)
            if ratio > 1.35:
                errors.append(f"{qid}: option-length giveaway ratio {ratio:.2f} > 1.35")
            for k, v in opts.items():
                if ABS_GIVEAWAY_RE.search(str(v)):
                    errors.append(f"{qid}: option {k} contains banned absolute giveaway phrasing")

        prov = q.get("provenance")
        if not isinstance(prov, dict):
            errors.append(f"{qid}: missing provenance object")
        else:
            if prov.get("origin") not in ("ficm-case", "de-novo"):
                errors.append(f"{qid}: invalid provenance.origin '{prov.get('origin')}'")
            if not str(prov.get("derivationNote", "")).strip():
                errors.append(f"{qid}: empty provenance.derivationNote")
            refs = prov.get("references", [])
            if not isinstance(refs, list) or len(refs) == 0:
                errors.append(f"{qid}: provenance.references must have >= 1 reference")
            else:
                for ref in refs:
                    if not str(ref.get("title", "")).strip() or not str(ref.get("url", "")).startswith("https://"):
                        errors.append(f"{qid}: invalid reference {ref}")

    cases_without_sba = [cid for cid, cnt in case_sba_counts.items() if cnt < 2]
    if cases_without_sba:
        errors.append(f"Cases with <2 SBAs: {cases_without_sba}")

    uncovered_ficm = [
        t["id"] for t in topics if t["frcaOverlap"] == "ficm-unique" and t["id"] not in covered_by_sba
    ]
    if uncovered_ficm:
        errors.append(f"FICM-Unique topics with 0 SBAs: {uncovered_ficm}")

    shorts = sum(1 for q in questions if q.get("type") == "short")
    longs = sum(1 for q in questions if q.get("type") == "long")
    print(f"Syllabus: {len(domains)} domains, {len(hillos)} HiLLOs, {len(topics)} topics")
    print(f"Cases:    {len(cases)} mapped cases (all have >=2 SBAs: {not cases_without_sba})")
    print(f"SBAs:     {len(questions)} total ({shorts} short 1-mk, {longs} long 2-mk)")
    print(f"Option distribution: {opt_dist}")
    print(f"Difficulty distribution (all 269): {dict(sorted(diff_dist.items()))}")
    print(f"Difficulty distribution (61 new HD): {dict(sorted(hd_diff_dist.items()))}")
    print(f"Syllabus topics covered by SBAs: {len(covered_by_sba)}/{len(topics)}")

    if errors:
        print("\nVALIDATION ERRORS:")
        for e in errors[:40]:
            print(" -", e)
        if len(errors) > 40:
            print(f" ... and {len(errors) - 40} more")
        sys.exit(1)

    print("\nALL VALIDATION CHECKS PASSED!")


if __name__ == "__main__":
    main()
