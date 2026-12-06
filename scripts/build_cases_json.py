"""
Review all 68 scraped FICM Cases of the Month in scripts/raw/cases_raw.json,
clean clinical summaries and key take-home messages, and map every case to exact
syllabus.json topic IDs to produce src/data/cases.json.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_PATH = os.path.join(ROOT, "scripts", "raw", "cases_raw.json")
SYLLABUS_PATH = os.path.join(ROOT, "src", "data", "syllabus.json")
OUT_PATH = os.path.join(ROOT, "src", "data", "cases.json")

# Explicit, clinically verified mapping for all 68 published FICM Cases of the Month
# Tuple: (clean_title, primaryTopicIds, secondaryTopicIds)
CASE_TOPIC_MAP = {
    "1": ("Major Trauma & Rib Fractures", ["1.5", "6.5"], ["5.1", "7.2"]),
    "2": ("Ethylene Glycol Ingestion", ["3.10", "2.5"], ["4.7", "4.8"]),
    "3": ("Subarachnoid Haemorrhage (Post-Coiling Deterioration)", ["3.6", "2.6"], ["6.3", "10.1"]),
    "4": ("Legionnaires' Disease", ["3.1-resp", "4.2"], ["2.4", "4.8"]),
    "5": ("Pneumococcal Meningitis", ["3.6", "4.2"], ["2.4", "5.15"]),
    "6": ("Lithium-Induced Nephrogenic Diabetes Insipidus", ["3.1-endo", "4.8"], ["3.4", "3.10"]),
    "7": ("Massive Pulmonary Embolism", ["3.1-resp", "3.3"], ["2.6", "4.4"]),
    "8": ("New-Onset Atrial Fibrillation in Critical Illness", ["3.1-card", "2.3"], ["4.8", "BS-PHARM-SYST"]),
    "9": ("Severe Pre-Eclampsia", ["3.11", "1.1"], ["4.1", "BS-PHYS-ENDO"]),
    "10": ("Wound Botulism", ["3.6", "4.6"], ["3.10", "4.2"]),
    "11": ("VV-ECMO for Severe Respiratory Failure", ["3.8", "4.5"], ["4.6", "10.1"]),
    "12": ("Post-Cardiac Arrest Care", ["1.3", "1.2"], ["3.6", "8.4"]),
    "13": ("Severe Acute Pancreatitis", ["3.7", "4.9"], ["3.9", "4.4"]),
    "14": ("Miller Fisher Syndrome", ["3.6", "5.15"], ["4.6", "7.1"]),
    "15": ("Tumour Lysis Syndrome & Rasburicase-Induced Methaemoglobinaemia", ["3.1-haem", "4.1"], ["3.4", "2.5"]),
    "16": ("Cerebral Oedema (DKA / Osmotic Demylination)", ["3.6", "4.8"], ["3.1-endo", "9.1"]),
    "17": ("Haemophagocytic Lymphohistiocytosis (HLH)", ["3.1-haem", "2.8"], ["3.9", "4.2"]),
    "18": ("Myasthenic Crisis", ["3.6", "4.6"], ["4.1", "7.3"]),
    "19": ("Thrombotic Thrombocytopenic Purpura (TTP)", ["3.1-haem", "2.8"], ["3.4", "4.3"]),
    "20": ("Hypertensive Emergency", ["1.1", "3.1-card"], ["3.6", "4.1"]),
    "21": ("Diffuse Alveolar / Pulmonary Haemorrhage", ["3.1-resp", "3.1-rheum"], ["5.5", "4.6"]),
    "22": ("Intra-Abdominal Hypertension & Abdominal Compartment Syndrome", ["3.7", "3.4"], ["6.1", "2.7"]),
    "23": ("Obstetric Critical Care & Severe SARS-CoV-2", ["3.11", "3.8"], ["4.6", "BS-PHYS-ENDO"]),
    "24": ("Acute Respiratory Failure in Haematology (PJP / Opportunistic)", ["3.1-resp", "3.1-haem"], ["4.2", "5.5"]),
    "25": ("ANCA-Associated Vasculitis", ["3.1-rheum", "3.4"], ["2.8", "3.1-resp"]),
    "26": ("Paracetamol Overdose & Acute Liver Failure", ["3.5", "3.10"], ["4.1", "BS-PHYS-GI"]),
    "27": ("Severe Rhabdomyolysis", ["3.1-rheum", "3.4"], ["4.8", "4.7"]),
    "28": ("Cardiac Tamponade", ["3.1-card", "5.13"], ["3.3", "2.6"]),
    "29": ("Paediatric Bronchiolitis", ["9.1", "5.1"], ["4.6", "BS-ANAT-RESP"]),
    "30": ("Acute Aortic Dissection", ["3.1-card", "2.6"], ["1.1", "6.2"]),
    "31": ("Mitral Stenosis & Right Ventricular Failure", ["3.1-card", "3.3"], ["4.4", "BS-PHYS-CV"]),
    "32": ("Diagnosis of Death Using Neurological Criteria (Brainstem Death)", ["8.4", "8.5"], ["8.2", "12.12"]),
    "33": ("Toxic Shock Syndrome", ["3.1-rheum", "3.9"], ["4.2", "3.3"]),
    "34": ("Carbon Monoxide Poisoning", ["3.10", "2.5"], ["5.1", "BS-PHYS-RESP"]),
    "35": ("Calcium Channel Blocker Overdose", ["3.10", "3.3"], ["4.4", "4.5"]),
    "36": ("The Collapsed Neonate", ["9.1", "3.3"], ["1.1", "BS-ANAT-CV"]),
    "37": ("Diabetic Ketoacidosis (DKA)", ["3.1-endo", "4.8"], ["2.5", "4.4"]),
    "38": ("Acute Spinal Cord Injury", ["3.6", "6.5"], ["1.5", "BS-PHYS-NEURO"]),
    "39": ("Traumatic Brain Injury", ["3.6", "1.5"], ["6.3", "BS-PHYS-NEURO"]),
    "40": ("Acute Respiratory Distress Syndrome (ARDS)", ["3.8", "4.6"], ["4.5", "BS-PHYS-RESP"]),
    "41": ("Posterior Reversible Encephalopathy Syndrome (PRES)", ["3.6", "3.11"], ["1.1", "2.6"]),
    "42": ("Maternal Collapse & Peripartum Cardiac Arrest", ["3.11", "1.2"], ["1.1", "BS-PHYS-ENDO"]),
    "43": ("Refeeding Syndrome", ["4.9", "4.8"], ["BS-PHYS-GI", "3.2"]),
    "44": ("High Anion Gap Metabolic Acidosis (5-Oxoproline / Pyroglutamic Acid)", ["4.8", "2.5"], ["4.1", "3.10"]),
    "45 (Part 1)": ("Major Obstetric Haemorrhage — Part 1 (Initial Resuscitation)", ["3.11", "4.3"], ["3.3", "4.4"]),
    "45 (Part 2)": ("Major Obstetric Haemorrhage — Part 2 (Coagulopathy & Ongoing Care)", ["3.11", "4.3"], ["2.8", "1.1"]),
    "46": ("Major Burn Injury: Taming the Flames", ["1.6", "5.2"], ["4.4", "6.5"]),
    "47": ("Hyperosmolar Hyperglycaemic State (HHS)", ["3.1-endo", "4.8"], ["3.4", "4.4"]),
    "48": ("Nephrogenic Diabetes Insipidus", ["3.1-endo", "4.8"], ["3.4", "4.1"]),
    "49": ("Hyperinflammatory State in ICU (HLH / Cytokine Storm)", ["3.1-haem", "3.9"], ["2.8", "4.1"]),
    "50": ("Exertional & Classical Heatstroke", ["1.1", "3.1-rheum"], ["3.5", "3.6"]),
    "51": ("Pulmonary Hypertension & RV Failure", ["3.1-resp", "3.3"], ["4.4", "BS-PHYS-CV"]),
    "52": ("The Shocked Patient (Multimodal Shock & Lactate)", ["3.3", "4.4"], ["2.7", "5.14"]),
    "53": ("Acute Fatty Liver of Pregnancy (AFLP)", ["3.11", "3.5"], ["2.8", "4.3"]),
    "54": ("Inpatient Overdose & Cardiac Arrest (TCA / Beta-Blocker / Cardiotoxins)", ["3.10", "1.2"], ["2.3", "4.4"]),
    "55": ("Sudden-Onset Weakness & NSAID-Induced Type 1 Renal Tubular Acidosis", ["4.8", "3.4"], ["3.6", "4.1"]),
    "56": ("Progressive Multi-Organ Dysfunction & Paraproteinaemia / Amyloid", ["3.1-haem", "2.8"], ["3.4", "3.3"]),
    "57": ("Haematology Patient with Shock (Neutropenic Sepsis / TLS)", ["3.1-haem", "3.9"], ["4.2", "4.4"]),
    "58": ("Severe Leptospirosis (Weil's Disease)", ["3.9", "3.5"], ["3.4", "3.1-resp"]),
    "59": ("Unexplained Postoperative Unresponsiveness (Cerebral Air/Gas Embolism)", ["3.6", "6.3"], ["5.10", "10.1"]),
    "60": ("Acidotic Coma & Unexplained Rigidity (GLP-1/GIP Ketoacidosis & Serotonin/NMS)", ["3.1-endo", "3.10"], ["4.8", "3.6"]),
    "61": ("Resuscitation at an Extreme (Severe Accidental Hypothermia)", ["1.2", "1.1"], ["4.5", "BS-PHYS-GI"]),
    "62": ("Silent Kidneys, Hidden Clots (AF & Bilateral Renal Artery Thrombosis)", ["3.4", "3.1-card"], ["2.3", "4.1"]),
    "63": ("Hyperactive/Hypoactive Delirium & Confusion in Sepsis", ["7.2", "3.6"], ["3.9", "7.3"]),
    "64": ("Flexible Bronchoscopy in ICU (PJP Diagnosis)", ["5.5", "3.1-resp"], ["2.4", "4.2"]),
    "65": ("Post-MI Cardiogenic Shock & Ventricular Septal Defect (PAC Monitoring)", ["3.1-card", "5.14"], ["3.3", "6.2"]),
    "66": ("Progressive Neuromuscular Decline (Necrotising Myopathy / Sjögren's)", ["3.6", "3.1-rheum"], ["4.6", "2.8"]),
    "67": ("Pharmacokinetics in Critical Illness & Antibiotic Dosing", ["4.2", "BS-PHARM-PK"], ["3.9", "4.1"]),
}


def clean_lines(text: str):
    out = []
    skip_exact = {
        "home",
        "education",
        "overview",
        "in this section",
        "key take home messages",
        "key take-home messages",
        "take home messages",
        "take-home messages",
        "take home message",
        "take home message:",
        "take home messages:",
        "references",
        "further reading",
        "case of the month archive",
    }
    for ln in text.splitlines():
        s = " ".join(ln.split()).strip()
        if not s:
            continue
        sl = s.lower()
        if sl in skip_exact:
            continue
        if sl.startswith(("published ", "case of the month #", "next ", "previous ", "author", "written by", "first published", "keywords:", "theme:")):
            continue
        out.append(s)
    return out


def extract_summary(c: dict) -> str:
    ov = ""
    for k, v in c.get("subpages", {}).items():
        if "overview" in k.lower():
            ov = v
            break
    if not ov or len(ov) < 80:
        ov = c.get("mainText", "")
    lines = clean_lines(ov)
    # Filter out short table-of-contents lines before actual prose
    prose = [ln for ln in lines if len(ln) > 40 or any(ch in ln for ch in (".", "HR", "BP", "GCS", "pH"))]
    joined = " ".join(prose[:5]) if prose else " ".join(lines[:5])
    if len(joined) > 420:
        cut = joined[:420].rsplit(".", 1)[0]
        joined = (cut + ".") if len(cut) > 120 else (joined[:417] + "…")
    return joined or c["pageTitle"]


def extract_take_homes(c: dict) -> list[str]:
    take_txt = ""
    for k, v in c.get("subpages", {}).items():
        kl = k.lower()
        if any(w in kl for w in ("take", "key message", "summary")):
            take_txt = v
            break
    if not take_txt:
        # Use longest non-overview subpage or mainText
        candidates = [v for k, v in c.get("subpages", {}).items() if "overview" not in k.lower()]
        take_txt = max(candidates, key=len) if candidates else c.get("mainText", "")

    lines = clean_lines(take_txt)
    # Keep concise distinct bullets (skip raw question titles if possible)
    take_homes = []
    for ln in lines:
        ln_clean = ln.lstrip("•-0123456789.) ").strip()
        if len(ln_clean) < 20:
            continue
        if ln_clean.endswith("?") and len(lines) > 4:
            continue
        if len(ln_clean) > 220:
            ln_clean = ln_clean[:217].rsplit(" ", 1)[0] + "…"
        if ln_clean not in take_homes:
            take_homes.append(ln_clean)
        if len(take_homes) >= 5:
            break

    if not take_homes:
        take_homes = [f"Review official FICM Case #{c['caseNumber']} clinical discussion and references on ficm.ac.uk."]
    return take_homes


def main():
    raw = json.load(open(RAW_PATH, encoding="utf-8"))
    syllabus = json.load(open(SYLLABUS_PATH, encoding="utf-8"))
    topic_map = {t["id"]: t for t in syllabus["topics"]}

    cases_out = []
    for c in raw:
        cnum = str(c["caseNumber"])
        if cnum not in CASE_TOPIC_MAP:
            raise KeyError(f"Unmapped case number: {cnum} ({c['pageTitle']})")
        clean_title, prim, sec = CASE_TOPIC_MAP[cnum]

        # Validate topic IDs
        for tid in prim + sec:
            if tid not in topic_map:
                raise KeyError(f"Invalid topic ID '{tid}' in Case #{cnum}")

        # Derive frcaOverlap from primary topics (highest priority among primaries)
        rank = {"ficm-unique": 0, "partial": 1, "high-frca": 2}
        frca_overlap = min((topic_map[tid]["frcaOverlap"] for tid in prim), key=lambda x: rank[x])

        cid = "cotm-" + re.sub(r"[^a-z0-9]+", "-", cnum.lower()).strip("-")
        if cnum == "45 (Part 1)":
            cid = "cotm-45-1"
        elif cnum == "45 (Part 2)":
            cid = "cotm-45-2"

        cases_out.append(
            {
                "id": cid,
                "caseNumber": cnum,
                "sortOrder": c["sortOrder"],
                "title": clean_title,
                "publishDate": c.get("publishDate", ""),
                "authors": c.get("authors", ""),
                "url": c["url"],
                "keywords": c.get("keywords", []),
                "sectionHeadings": c.get("sectionHeadings", []),
                "clinicalSummary": extract_summary(c),
                "keyTakeHomes": extract_take_homes(c),
                "primaryTopicIds": prim,
                "secondaryTopicIds": sec,
                "frcaOverlap": frca_overlap,
            }
        )

    cases_out.sort(key=lambda x: x["sortOrder"])
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(cases_out, f, indent=2, ensure_ascii=False)

    covered_topics = set()
    for item in cases_out:
        covered_topics.update(item["primaryTopicIds"])
        covered_topics.update(item["secondaryTopicIds"])

    uncovered_ficm_unique = [
        f"{t['id']} ({t['title'][:45]})"
        for t in syllabus["topics"]
        if t["frcaOverlap"] == "ficm-unique" and t["id"] not in covered_topics
    ]
    print(f"Wrote {len(cases_out)} mapped cases to {OUT_PATH}")
    print(f"Syllabus topics covered by at least 1 Case: {len(covered_topics)}/{len(syllabus['topics'])}")
    print(f"FICM-Unique topics with NO Case of the Month ({len(uncovered_ficm_unique)}):")
    for u in uncovered_ficm_unique:
        print("  -", u)


if __name__ == "__main__":
    main()
