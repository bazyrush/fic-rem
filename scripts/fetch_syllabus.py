"""
Parse the official FFICM Examinations Syllabus (v1.0 March 2022) and 2021 ICM HiLLO
competency mapping spreadsheet into structured `src/data/syllabus.json`.
"""
import json
import os
import re
import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, "scripts", "raw")
OUT_PATH = os.path.join(ROOT, "src", "data", "syllabus.json")

DOMAINS = [
    {
        "id": "D1",
        "number": 1,
        "title": "Domain 1: Resuscitation and initial management of the acutely ill patient",
        "shortTitle": "Resuscitation & Initial Mgmt",
        "description": "Structured ABCDE stabilisation, ALS, post-resuscitation care, triage/ICU admission, trauma, burns, and mass casualties.",
    },
    {
        "id": "D2",
        "number": 2,
        "title": "Domain 2: Diagnosis, Assessment, Investigation, Monitoring and Data Interpretation",
        "shortTitle": "Diagnosis, Monitoring & Data",
        "description": "History/exam, ECGs, microbiology interpretation, blood gases, imaging (CXR/CT/echo), physiological trends, and lab integration.",
    },
    {
        "id": "D3",
        "number": 3,
        "title": "Domain 3: Disease Management",
        "shortTitle": "Disease Management",
        "description": "Acute medical conditions, comorbidities, circulatory/renal/liver/neurological/GI failure, ARDS, sepsis, toxicology, and maternal critical care.",
    },
    {
        "id": "D4",
        "number": 4,
        "title": "Domain 4: Therapeutic interventions / Organ support in single or multiple organ failure",
        "shortTitle": "Organ Support & Therapeutics",
        "description": "Safe prescribing, antimicrobials, blood products, vasoactive drugs, mechanical circulatory support, ventilation/weaning, RRT, electrolytes/acid-base, nutrition.",
    },
    {
        "id": "D5",
        "number": 5,
        "title": "Domain 5: Practical procedures",
        "shortTitle": "Practical Procedures",
        "description": "O2 devices, emergency/difficult airway, bronchoscopy/BAL, tracheostomy, chest drain, vascular access, pacing, pericardiocentesis, cardiac output, LP, paracentesis, Sengstaken, NGT.",
    },
    {
        "id": "D6",
        "number": 6,
        "title": "Domain 6: Perioperative Care",
        "shortTitle": "Perioperative Care",
        "description": "High-risk surgical patient, cardiac surgery, craniotomy, solid organ transplantation, and trauma perioperative ICU care.",
    },
    {
        "id": "D7",
        "number": 7,
        "title": "Domain 7: Comfort and recovery",
        "shortTitle": "Comfort, Rehab & Recovery",
        "description": "Psychosocial/physical consequences (PICS), pain & delirium, sedation & NMB, ICU discharge, ward follow-up, and post-ICU rehabilitation.",
    },
    {
        "id": "D8",
        "number": 8,
        "title": "Domain 8: End of life care",
        "shortTitle": "End of Life & Organ Donation",
        "description": "Withholding/withdrawing treatment, family discussions, palliative care, brainstem death testing (DNC), DBD physiological support, and DCD donation.",
    },
    {
        "id": "D9",
        "number": 9,
        "title": "Domain 9: Paediatric care",
        "shortTitle": "Paediatric Care",
        "description": "Recognition and initial management of paediatric emergencies (including weight estimation, sepsis, croup/bronchiolitis/DKA) and child protection.",
    },
    {
        "id": "D10",
        "number": 10,
        "title": "Domain 10: Transport",
        "shortTitle": "Critical Care Transport",
        "description": "Intra-hospital and inter-hospital transfer of the mechanically ventilated critically ill patient.",
    },
    {
        "id": "D11",
        "number": 11,
        "title": "Domain 11: Patient safety and health systems management",
        "shortTitle": "Safety, Scoring & Management",
        "description": "MDT ward rounds, infection control, environmental safety, critical incidents, case conferences, guidelines/bundles, severity scoring (APACHE/SOFA/ICNARC), GPICS.",
    },
    {
        "id": "D12",
        "number": 12,
        "title": "Domain 12: Professionalism",
        "shortTitle": "Professionalism, Law & Ethics",
        "description": "Communication, documentation, capacity/consent/MCA/DoLS, cultural/religious considerations (e.g., blood refusal), confidentiality, handover, ethics, teaching, QI & appraisal.",
    },
    {
        "id": "BS",
        "number": 13,
        "title": "Basic sciences",
        "shortTitle": "Basic Sciences & Stats",
        "description": "Applied anatomy, physiology & biochemistry, ICU pharmacology/PK-PD, physics & clinical measurement, and research/statistics.",
    },
]

HILLOS = [
    {"id": 1, "number": 1, "category": "generic", "title": "Function within NHS organisational and management systems whilst adhering to legal and ethical frameworks"},
    {"id": 2, "number": 2, "category": "generic", "title": "Focus on patient safety and deliver quality improvement within legal and ethical frameworks"},
    {"id": 3, "number": 3, "category": "generic", "title": "Undertake medical research, ethics, methodology, and appropriate data management/interpretation"},
    {"id": 4, "number": 4, "category": "generic", "title": "Act as an effective clinical teacher and provide educational and clinical supervision"},
    {"id": 5, "number": 5, "category": "clinical", "title": "Identify, resuscitate and stabilise a critically ill patient and undertake safe intra/inter-hospital transfer"},
    {"id": 6, "number": 6, "category": "clinical", "title": "Initiate, request and interpret investigations and advanced monitoring; provide advanced organ support"},
    {"id": 7, "number": 7, "category": "clinical", "title": "Provide pre-operative optimisation, post-operative critical care, organ support and pain relief"},
    {"id": 8, "number": 8, "category": "clinical", "title": "Manage physical/psychosocial consequences of critical illness, withdrawal of LST, EOL care and organ donation"},
    {"id": 9, "number": 9, "category": "clinical", "title": "Lead and manage a critical care service and multidisciplinary team across multiple critically ill patients"},
    {"id": 10, "number": 10, "category": "clinical", "title": "Induction of anaesthesia, airway control, care of the unconscious patient and physiological impact of surgery"},
    {"id": 11, "number": 11, "category": "clinical", "title": "Diagnostic, investigational and management skills for acutely ill ward patients requiring ICU assessment"},
    {"id": 12, "number": 12, "category": "clinical", "title": "Manage medical and surgical neurological diseases, raised ICP, CNS infections and neuromuscular disorders"},
    {"id": 13, "number": 13, "category": "clinical", "title": "Recognise, stabilise and manage common paediatric emergencies and safeguarding legislation"},
    {"id": 14, "number": 14, "category": "clinical", "title": "Perioperative care of cardiothoracic surgical patients including specialised cardiovascular support"},
]

# Examiner Weak-Area Flags from March 2024, October 2024, and March 2025 FICM Reports
EXAMINER_FLAGS = {
    "1.2": "Oct 2024 & Mar 2025 Examiner Reports: CPR in pregnancy (perimortem caesarean/resuscitative hysterotomy & aortocaval compression) scored poorly.",
    "2.3": "Mar 2024, Oct 2024 & Mar 2025 Reports: ECG interpretation, specifically failing to recognise atrial fibrillation and subtle ischaemic/electrolyte changes.",
    "2.4": "Oct 2024 & Mar 2025 Reports: ICU microbiology sampling, organism-antibiotic matching, and C. difficile two-step diagnostics scored poorly.",
    "2.6": "Mar 2024, Oct 2024 & Mar 2025 Reports: Radiology interpretation (pelvic fracture anatomy, CXR normal variants, CT brain/chest) scored poorly.",
    "2.8": "Oct 2024 Report: Interpretation of iron studies (ferritin, transferrin saturation, TIBC in inflammation vs iron deficiency) scored poorly.",
    "3.1-haem": "Oct 2024 Report: Iron studies interpretation and haematological critical care (TTP/HLH/TLS) remain high-yield weak areas.",
    "3.1-endo": "Oct 2024 & Mar 2025 Reports: Hyperglycaemia management (DKA/HHS) and recognising starvation ketosis scored poorly.",
    "3.6": "Mar 2025 & recent Reports: Neurocritical care syndromes (status, SAH/DCI, neuromuscular weakness) frequently discriminate borderline candidates.",
    "3.11": "Oct 2024 & Mar 2025 Reports: Resuscitation of the pregnant patient & maternal collapse repeatedly flagged as poorly answered.",
    "4.1": "Oct 2024 Report: ICU pharmacology — specifically dexmedetomidine, oseltamivir, and renal/CVVH drug dosing — scored poorly.",
    "4.2": "Oct 2024 & Mar 2025 Reports: Antimicrobial choice, PK/PD in critical illness, and clinical factors guiding escalation scored below Stage 2 expectation.",
    "4.3": "Mar 2025 Report: Management strategies when a patient refuses blood transfusion (Jehovah's Witness / capacity / alternatives) scored poorly.",
    "4.4": "Mar 2024 Report: Pharmacology of inotropes and vasoactive infusions flagged as difficult for candidates.",
    "4.6": "Oct 2024 & Mar 2025 Reports: Interpreting ventilator curves/waveforms and volume vs pressure control modes scored poorly.",
    "4.7": "Oct 2024 Report: CVVH practicalities (citrate/heparin anticoagulation, filter clotting, sieving, antibiotic dosing on CRRT) scored poorly.",
    "4.8": "Mar 2024 & Mar 2025 Reports: Starvation ketosis vs DKA/alcoholic ketoacidosis, hyperglycaemia, and phosphate physiology scored poorly.",
    "5.5": "Mar 2025 Report: Describing the practical aspects, indications, and complications of bronchoscopy on ICU scored poorly.",
    "7.3": "Oct 2024 Report: Pharmacology and practical use of dexmedetomidine in ICU sedation scored poorly.",
    "9.1": "Oct 2024 & Mar 2025 Reports: Paediatric questions and estimating the weight of a child (APLS formula) scored poorly.",
    "11.6": "Mar 2025 Report: Awareness and application of national UK guidelines relevant to ICM practice (BTS, NICE, ICS/FICM, RCUK).",
    "12.4": "Mar 2025 Report: Capacity assessment when refusing life-saving treatment, Best Interests decision-making, and blood refusal.",
    "BS-PHYS-RESP": "Mar 2024 & Mar 2025 Reports: Basic science of CO2 transport/carriage and physiology of oxygen delivery (DO2/VO2).",
    "BS-PHYS-CV": "Mar 2024 Report: Cardiac physiology (pressure-volume loops, venous return, Starling curve) flagged as weak.",
    "BS-PHARM-PK": "Oct 2024 Report: ICU pharmacokinetics/pharmacodynamics, antibiotic dosing in critical illness/CRRT, dexmedetomidine, and oseltamivir.",
}

# FRCA Overlap classification per syllabus code (for a UK dual trainee who recently passed FRCA)
# Values: ('ficm-unique' | 'partial' | 'high-frca', rationale)
FRCA_CLASSIFICATION = {
    "1.1": ("partial", "ABCDE & physiological safety overlap with FRCA, but ICU-specific prioritisation and triage differ."),
    "1.2": ("partial", "ALS is familiar from FRCA; however peri-arrest ICU nuances and CPR in pregnancy (Examiner Flag) need targeted revision."),
    "1.3": ("ficm-unique", "Post-ROSC targeted temperature management, prognostication timing (72h multimodal), and ICU neuro-protection are heavily FFICM-weighted."),
    "1.4": ("ficm-unique", "ICU admission/discharge criteria, escalation decisions, and outreach triage are core ICM consultant skills not tested deeply in FRCA."),
    "1.5": ("partial", "Major trauma resuscitation overlaps with FRCA trauma; focus on damage-control ICU resuscitation and tertiary survey."),
    "1.6": ("partial", "Airway burns and fluid resuscitation (Parkland) appear in FRCA; ICU inhalation injury and hypermetabolic care are FFICM depth."),
    "1.7": ("ficm-unique", "NHS major incident / mass casualty critical care surge planning (GPICS) is specific to ICM."),

    "2.1": ("high-frca", "Core history and clinical examination are foundational across FRCA and ICM."),
    "2.2": ("partial", "General investigations overlap with FRCA; ICU-specific diagnostic workups (procalcitonin, autoimmune/vasculitis panels) need ICU framing."),
    "2.3": ("partial", "ECG interpretation is in FRCA, but FFICM repeatedly tests subtle AF, hyperkalaemia, Brugada, and ischaemia in critical care."),
    "2.4": ("ficm-unique", "ICU microbiology interpretation (Gram stains, ESBL/CRE/AmpC, BAL vs endotracheal aspirate, fungal biomarkers, C. diff 2-step) is distinctly FICM."),
    "2.5": ("partial", "ABG and Stewart/anion-gap acid-base interpretation overlap with FRCA; focus on complex mixed ICU acid-base disorders."),
    "2.6": ("ficm-unique", "ICU radiology (CT head/thorax/abdo, pelvic trauma X-rays, CXR lines/effusions/ARDS, bedside FICE echo) is heavily tested in FFICM."),
    "2.7": ("partial", "Invasive monitoring trends overlap with FRCA, with added ICU focus on ScvO2, lactate clearance, and ICP/CPP trends."),
    "2.8": ("ficm-unique", "Integrating multisystem lab results (iron studies, haemolysis screens, autoimmune panels, CSF) is classic FFICM territory."),

    "3.1-resp": ("ficm-unique", "Severe CAP/HAP/VAP, massive haemoptysis, life-threatening asthma/COPD, and pulmonary hypertension crisis on ICU."),
    "3.1-card": ("partial", "ACS and arrhythmias overlap with FRCA; focus on cardiogenic shock phenotypes, myocarditis, infective endocarditis, and tamponade."),
    "3.1-endo": ("ficm-unique", "DKA, HHS, starvation ketosis, diabetes insipidus, SIADH, thyroid storm, myxoedema coma, and adrenal crisis are high-yield FICM topics."),
    "3.1-haem": ("ficm-unique", "TTP/HUS/DIC, HLH, tumour lysis syndrome, HIT, sickle cell chest crisis, neutropenic sepsis, and iron studies are distinctly FICM."),
    "3.1-rheum": ("ficm-unique", "ANCA-associated vasculitis, Goodpasture/anti-GBM, catastrophic APS, and lupus pneumonitis are core general-medicine ICU topics."),
    "3.2": ("partial", "Frailty, cirrhosis, CKD, and immunosuppression perioperative risk overlap with FRCA; ICU ceiling-of-care impact is FFICM-specific."),
    "3.3": ("partial", "Shock classification overlaps with FRCA; FFICM tests refractory shock phenotypes and multimodal haemodynamic resuscitation."),
    "3.4": ("ficm-unique", "KDIGO AKI, contrast/rhabdomyolysis/hepatorenal/obstetric AKI, and intrinsic renal causes are much deeper in FFICM than FRCA."),
    "3.5": ("ficm-unique", "Acute vs acute-on-chronic liver failure, paracetamol hepatotoxicity, King's College criteria, hepatic encephalopathy, and variceal bleeding."),
    "3.6": ("ficm-unique", "Neuro-ICU: refractory status epilepticus, SAH/DCI, malignant MCA, meningitis/encephalitis, GBS, myasthenic crisis, and ICU-AW."),
    "3.7": ("ficm-unique", "Severe acute pancreatitis, mesenteric ischaemia, GI bleeding, intra-abdominal hypertension/ACS, and fulminant colitis."),
    "3.8": ("partial", "ARDS Berlin criteria, lung-protective ventilation, proning, and rescue strategies (NMBA/ECMO referral) build beyond FRCA basics."),
    "3.9": ("partial", "Sepsis-3 and Surviving Sepsis Campaign are known from FRCA; FFICM tests nuances (steroids, fluid balance, source control, biomarkers)."),
    "3.10": ("ficm-unique", "ICU toxicology (salicylates, ethylene glycol/methanol, TCAs, CCB/beta-blocker, CO, lithium, serotonin/NMS, paracetamol, paraquat)."),
    "3.11": ("partial", "Obstetric emergencies (PPH, pre-eclampsia/eclampsia) overlap with FRCA; AFLP, amniotic fluid embolism, and CPR in pregnancy need ICU focus."),

    "4.1": ("ficm-unique", "ICU-specific prescribing: dexmedetomidine, oseltamivir, renal/hepatic/CRRT dose adjustments, and drug interactions in organ failure."),
    "4.2": ("ficm-unique", "Empirical & targeted ICU antimicrobials, PK/PD (time vs concentration-dependent, beta-lactam extended infusions), antifungals, and stewardship."),
    "4.3": ("partial", "Massive transfusion & blood products overlap with FRCA; focus on TRALI vs TACO and refusal of blood transfusion (Examiner Flag)."),
    "4.4": ("partial", "Fluid resuscitation and vasopressors/inotropes overlap with FRCA; focus on balanced crystalloids vs albumin and catecholamine-sparing agents."),
    "4.5": ("ficm-unique", "IABP, Impella, VA-ECMO, VV-ECMO, and ventricular assist devices are core FFICM topics rarely tested at depth in FRCA."),
    "4.6": ("partial", "Ventilation basics are FRCA; FFICM focuses on ventilator waveform asynchrony, APRV, NIV failure, and difficult weaning/extubation."),
    "4.7": ("ficm-unique", "CRRT modes (CVVH/CVVHD/CVVHDF), regional citrate anticoagulation & toxicity, filter clotting, and drug clearance on RRT."),
    "4.8": ("ficm-unique", "Complex Na/K/Ca/Mg/PO4 disturbances, refeeding syndrome, hyperglycaemia, starvation ketosis, and Stewart/strong-ion acid-base."),
    "4.9": ("ficm-unique", "Critical care nutrition (EN vs TPN timing, caloric/protein targets, refeeding prevention, prokinetics, trace elements)."),

    "5.1": ("high-frca", "Oxygen delivery devices, Venturi masks, and HFNO basics are heavily covered in FRCA."),
    "5.2": ("high-frca", "Emergency RSI and ICU airway management core skills overlap strongly with FRCA."),
    "5.3": ("high-frca", "DAS difficult/failed airway algorithms and eFONA are core FRCA territory."),
    "5.4": ("high-frca", "Endotracheal suctioning and closed-circuit principles are familiar from FRCA."),
    "5.5": ("ficm-unique", "ICU fibreoptic bronchoscopy, BAL indications/technique, mucosal haemorrhage, and ventilator adjustments (Mar 2025 Examiner Flag)."),
    "5.6": ("partial", "Percutaneous tracheostomy indications, timing (TracMan), complications, and NTSP emergency algorithms."),
    "5.7": ("partial", "Seldinger chest drain landmarks, triangle of safety, and management of air leak/haemothorax."),
    "5.8": ("high-frca", "Arterial line insertion, Allen's test, and waveform damping are standard FRCA knowledge."),
    "5.9": ("high-frca", "Ultrasound physics and vascular localisation principles are covered in FRCA."),
    "5.10": ("high-frca", "Central venous catheter insertion, complications, and tip confirmation are core FRCA."),
    "5.11": ("high-frca", "Defibrillation and synchronised cardioversion energy/safety are standard FRCA/ALS."),
    "5.12": ("partial", "Transcutaneous and transvenous temporary pacing indications, capture thresholds, and troubleshooting."),
    "5.13": ("ficm-unique", "Pericardiocentesis indications, echo-guided approach, and Beck's triad / tamponade physiology."),
    "5.14": ("partial", "Cardiac output monitors (LiDCO/PiCCO/PAC/oesophageal Doppler/echo) overlap with FRCA; PAC waveforms & ICU limitations are FFICM."),
    "5.15": ("partial", "LP contraindications (raised ICP/coagulopathy) and CSF interpretation (bacterial/viral/TB/SAH xanthochromia) on ICU."),
    "5.16": ("high-frca", "Thoracic/lumbar epidural analgesia management and local anaesthetic toxicity are core FRCA."),
    "5.17": ("ficm-unique", "Diagnostic & therapeutic paracentesis, SAAG gradient, SBP neutrophil criteria (>250/mm3), and albumin cover."),
    "5.18": ("ficm-unique", "Sengstaken-Blakemore / Minnesota tube insertion, balloon inflation pressures, traction, and complications."),
    "5.19": ("partial", "NGT insertion and NPSA pH/CXR confirmation checklist (never event prevention)."),
    "5.20": ("high-frca", "Urinary catheterisation and infection prevention are routine clinical practice."),

    "6.1": ("high-frca", "Pre-op risk stratification (CPET, POSSUM, Duke) and perioperative care are core Final FRCA."),
    "6.2": ("partial", "Post-cardiac surgery tamponade, bleeding resternotomy (CALS protocol), low cardiac output, and pacing."),
    "6.3": ("partial", "Post-craniotomy care overlaps with FRCA neuroanaesthesia; focus on sodium disorders (SIADH/CSW/DI) and vasospasm."),
    "6.4": ("ficm-unique", "ICU care after liver, renal, heart/lung transplantation, immunosuppressive drug toxicities (tacrolimus/ciclosporin), and rejection."),
    "6.5": ("partial", "Post-op trauma ICU care: fat embolism, rhabdomyolysis, compartment syndrome, and DVT prophylaxis timing."),

    "7.1": ("ficm-unique", "Post-Intensive Care Syndrome (PICS), ICU diaries, sleep hygiene, and family psychological morbidity."),
    "7.2": ("partial", "Pain scores (CPOT/BPS) and ICU delirium (CAM-ICU, ICDSC, non-pharmacological bundles) go beyond FRCA acute pain."),
    "7.3": ("partial", "Sedation holds, RASS targets, dexmedetomidine (Examiner Flag), propofol infusion syndrome, and ICU neuromuscular blockade."),
    "7.4": ("ficm-unique", "NICE CG83 rehabilitation after critical illness, step-down communication, and critical care recovery clinics."),
    "7.5": ("ficm-unique", "GPICS safe ICU discharge criteria, out-of-hours discharge risk, and readmission prevention."),
    "7.6": ("ficm-unique", "Post-ICU ward follow-up, critical care outreach, and tracheostomy decannulation pathways."),
    "7.7": ("ficm-unique", "Post-hospital ICU follow-up clinics, PTSD/anxiety screening, and long-term functional outcomes."),

    "8.1": ("ficm-unique", "GMC/FICM framework for withholding/withdrawing life-sustaining treatment and resolving family-clinician disagreement."),
    "8.2": ("ficm-unique", "Breaking bad news, ceiling-of-treatment discussions, and shared decision-making with surrogates."),
    "8.3": ("ficm-unique", "Symptom control during withdrawal of ventilation/organ support and palliative care in ICU."),
    "8.4": ("ficm-unique", "AoMRC 2008/2025 Code of Practice for Diagnosis and Confirmation of Death (DNC): preconditions, exclusions, cranial nerves, apnoea test."),
    "8.5": ("ficm-unique", "Physiological optimisation of the DBD organ donor (Extended Criteria, diabetes insipidus, methylprednisolone, lung-protective targets)."),
    "8.6": ("ficm-unique", "Donation after Circulatory Death (DCD) Maastricht categories, warm ischaemia time, and ethical separation of care."),

    "9.1": ("ficm-unique", "Paediatric emergency stabilisation for adult intensivists: weight estimation, croup/epiglottitis/bronchiolitis, sepsis, DKA, collapsed neonate (Examiner Flag)."),
    "9.2": ("ficm-unique", "UK child protection legislation (Children Act, Working Together, non-accidental injury red flags in ICU)."),

    "10.1": ("ficm-unique", "ICS/FICM/AAGBI guidelines for safe transfer of critically ill patients, oxygen cylinder calculations, and physiological hazards of transport."),

    "11.1": ("ficm-unique", "Leading the ICU MDT ward round, daily care bundles (FAST-HUG), and prioritising competing ICU beds."),
    "11.2": ("ficm-unique", "ICU infection control, ICCQIP, ventilator care bundle, CVC/CAUTI prevention, and isolation/outbreak management."),
    "11.3": ("partial", "Radiation, MRI, laser, and sharps safety overlap with FRCA; ICU ergonomic/manual handling & staff wellbeing are FFICM."),
    "11.4": ("partial", "Critical incident reporting, Datix/PSIRF, never events (NGT/wrong blood), and Duty of Candour."),
    "11.5": ("ficm-unique", "Organising MDT case conferences for complex prolonged-stay ICU patients."),
    "11.6": ("ficm-unique", "Critical appraisal and application of UK national guidelines (GPICS v2.1, NICE, ICS, BTS, FICM)."),
    "11.7": ("ficm-unique", "APACHE II, ICNARC CMP model, SOFA/qSOFA, Charlson, Rockwood CFS, Standardised Mortality Ratio (SMR), and nursing ratios (GPICS)."),
    "11.8": ("ficm-unique", "GPICS staffing standards, critical care networks, surge capacity, bed flow, and NHS commissioning."),

    "12.1": ("partial", "Communication skills overlap with FRCA SOE/OSCE, framed around complex ICU family/end-of-life conversations."),
    "12.2": ("partial", "MDT communication and SBAR escalation across referring specialties."),
    "12.3": ("high-frca", "GMC Good Medical Practice record-keeping and contemporaneous documentation."),
    "12.4": ("ficm-unique", "Mental Capacity Act 2005, Adults with Incapacity (Scotland), Best Interests, IMCA, LPA, Advance Decisions (ADRT), and DoLS/LPS (Examiner Flag)."),
    "12.5": ("ficm-unique", "Cultural/religious considerations in ICU, specifically Jehovah's Witness blood refusal and end-of-life beliefs (Mar 2025 Examiner Flag)."),
    "12.6": ("high-frca", "Caldicott principles, GDPR, confidentiality, and coroner referrals."),
    "12.7": ("high-frca", "Human factors, leadership, and teamworking (shared with FRCA)."),
    "12.8": ("high-frca", "Structured clinical handover and continuity of care."),
    "12.9": ("ficm-unique", "Critical care outreach, NEWS2 escalation, and supporting ward teams."),
    "12.10": ("high-frca", "Clinical supervision and appropriate delegation."),
    "12.11": ("high-frca", "Professional responsibility and personal limitations."),
    "12.12": ("ficm-unique", "Medical ethics (4 pillars, futility, Court of Protection escalation, Organ Donation deemed consent / Max and Keira's Law)."),
    "12.13": ("high-frca", "CPD and evidence-based integration into practice."),
    "12.14": ("high-frca", "Multidisciplinary teaching and simulation."),
    "12.15": ("partial", "PDSA quality improvement, clinical audit, and research governance (GCP, deferred consent in emergency ICU trials)."),

    "BS-ANAT-RESP": ("high-frca", "Airway, larynx, thoracic inlet, pleura, and diaphragm anatomy are extensively tested in Primary FRCA."),
    "BS-ANAT-CV": ("high-frca", "Cardiac chambers, conducting system, great vessels, and foetal circulation are Primary FRCA staples."),
    "BS-ANAT-NEURO": ("high-frca", "Brain subdivisions, spinal tracts, CSF circulation, brachial plexus, and cranial nerves are core Primary FRCA."),
    "BS-ANAT-SURF": ("high-frca", "Surface anatomy for CVC, chest drain, cricothyroidotomy, and pericardiocentesis overlaps strongly with FRCA."),
    "BS-PHYS-CELL": ("high-frca", "Cell membranes, immunity, acid-base buffers, oncotic pressure, and neuromuscular junction are core FRCA."),
    "BS-PHYS-RESP": ("partial", "O2/CO2 transport and V/Q overlap with FRCA, but IPPV/PEEP cardio-respiratory interactions and O2 delivery equations remain Examiner Red Flags."),
    "BS-PHYS-CV": ("partial", "Cardiac cycle and Starling curve are FRCA, though Guyton venous return & ICU haemodynamics frequently catch candidates out."),
    "BS-PHYS-RENAL": ("partial", "GFR, clearance, and tubular physiology are FRCA; pathophysiology of AKI and electrolyte handling are key for ICU."),
    "BS-PHYS-NEURO": ("partial", "ICP, Monro-Kellie, CBF autoregulation, and pain pathways overlap with FRCA; spinal cord lesions & brain injury physiology are FFICM."),
    "BS-PHYS-GI": ("ficm-unique", "Liver metabolic functions, LFTs, gut motility, trace elements, starvation/stress response, and refeeding metabolism."),
    "BS-PHYS-ENDO": ("ficm-unique", "Adrenocortical, thyroid/parathyroid, calcium homeostasis, endocrine pancreas, and physiological changes of pregnancy."),
    "BS-PHARM-CHEM": ("high-frca", "Ionisation, pKa, partition coefficients, isomerism, and Michaelis-Menten kinetics are classic Primary FRCA."),
    "BS-PHARM-PK": ("ficm-unique", "PK/PD changes in critical illness (augmented renal clearance, hypoalbuminaemia, Vd expansion, CRRT clearance) — high-yield FFICM."),
    "BS-PHARM-SYST": ("partial", "Anaesthetics/opioids/NMBs are high FRCA; focus on ICU antibiotics, immunosuppressants, anticoagulants, and dexmedetomidine."),
    "BS-PHYS-MEAS": ("high-frca", "Gas laws, Poiseuille/Bernoulli, transducers/damping, capnography, oximetry, and electrical safety are classic Primary FRCA."),
    "BS-STATS": ("high-frca", "Study design, power, parametric/non-parametric tests, Type I/II errors, and meta-analysis are core FRCA."),
}


def parse_hillo_map():
    wb = openpyxl.load_workbook(os.path.join(RAW_DIR, "icm_hillo_mapping.xlsx"), data_only=True)
    ws = wb["Overview"]
    mapping = {}
    for row in ws.iter_rows(values_only=True):
        if not row[0]:
            continue
        cell0 = str(row[0]).replace("\xa0", " ").strip()
        m = re.match(r"^(\d+\.\d+)\s+(.+)$", cell0)
        if m and row[1]:
            code = m.group(1)
            hillos = [int(x.strip()) for x in str(row[1]).split(",") if x.strip().isdigit()]
            mapping[code] = hillos
    return mapping


def clean_pdf_lines():
    with open(os.path.join(RAW_DIR, "syllabus_full.txt"), "r", encoding="utf-8") as f:
        text = f.read()
    lines = text.splitlines()
    cleaned = []
    skip_patterns = [
        r"^---\s*PAGE\s+\d+\s*---$",
        r"^FFICM Examinations Syllabus$",
        r"^v1\.0 March 2022$",
        r"^\d+\s*\(of\s*66\)$",
    ]
    for ln in lines:
        s = ln.strip()
        if not s:
            continue
        if any(re.match(p, s) for p in skip_patterns):
            continue
        cleaned.append(s)
    return cleaned


def extract_domain_topics(cleaned_lines, hillo_map):
    # Find start of Domain 1 body (after TOC, i.e., second occurrence of Domain 1:)
    start_idx = 0
    seen = 0
    for i, ln in enumerate(cleaned_lines):
        if ln.startswith("Domain 1: Resuscitation and initial management"):
            seen += 1
            if seen == 2:
                start_idx = i
                break

    bs_idx = len(cleaned_lines)
    for i in range(start_idx, len(cleaned_lines)):
        if cleaned_lines[i] == "Basic sciences":
            bs_idx = i
            break

    body_lines = cleaned_lines[start_idx:bs_idx]

    # Parse sections by X.Y code headers
    section_re = re.compile(r"^(\d+\.\d+)\s+(.+)$")
    domain_re = re.compile(r"^Domain\s+(\d+)\s*[:;]\s*(.+)$")

    sections = []
    cur_domain = 1
    cur_sec = None
    i = 0
    while i < len(body_lines):
        ln = body_lines[i]
        dm = domain_re.match(ln)
        if dm:
            cur_domain = int(dm.group(1))
            i += 1
            continue

        sm = section_re.match(ln)
        if sm:
            code = sm.group(1)
            title = sm.group(2).strip()
            # Handle wrapped 2-line title if next line looks like continuation (lowercase start or ends previous awkwardly)
            if i + 1 < len(body_lines):
                nxt = body_lines[i + 1]
                if (
                    not section_re.match(nxt)
                    and not domain_re.match(nxt)
                    and (
                        nxt[0].islower()
                        or title.endswith(("and", "with", "of", "the", "to", "or", "in", "following"))
                        or nxt.startswith(("under supervision", "support", "patient", "outside", "delivery", "decision"))
                    )
                ):
                    title = f"{title} {nxt}".strip()
                    i += 1
            if cur_sec:
                sections.append(cur_sec)
            cur_sec = {
                "domainNum": cur_domain,
                "code": code,
                "title": title,
                "raw_lines": [],
            }
            i += 1
            continue

        if cur_sec is not None:
            cur_sec["raw_lines"].append(ln)
        i += 1

    if cur_sec:
        sections.append(cur_sec)

    # Deduplicate consecutive grouped headers that share empty raw_lines? Keep every section code!
    # Also note 3.1 contains multiple medical systems (resp, card, endo, haem, rheum) -> split 3.1 into 5 focused revision topics!
    topics = []

    def compress_bullets(raw_lines, limit=12):
        bullets = []
        buf = ""
        for ln in raw_lines:
            if ln in ("Knowledge", "Skills", "Behaviours", "Attitudes", "Workplace", "Domain"):
                continue
            cleaned = ln.lstrip("•- ").strip()
            if not cleaned:
                continue
            if ln.startswith("•") or (buf and (buf.endswith((".", ":", ")")) or cleaned[0].isupper())):
                if buf:
                    bullets.append(buf)
                buf = cleaned
            else:
                buf = f"{buf} {cleaned}".strip() if buf else cleaned
        if buf:
            bullets.append(buf)
        # Keep unique concise bullets
        seen_b = set()
        out = []
        for b in bullets:
            b_short = b[:180] + ("…" if len(b) > 180 else "")
            if b_short.lower() not in seen_b and len(b_short) > 6:
                seen_b.add(b_short.lower())
                out.append(b_short)
            if len(out) >= limit:
                break
        return out

    # Special split for 3.1 (Acute medical conditions)
    SPLIT_3_1 = [
        (
            "3.1-resp",
            "3.1a",
            "Acute respiratory emergencies (asthma, COPD, pneumonia, haemoptysis, PE, pulmonary hypertension)",
            [
                "Severe community- and hospital-acquired pneumonia; atypical pneumonias (Legionella, PCP)",
                "Life-threatening asthma and acute exacerbations of COPD",
                "Massive haemoptysis, pulmonary haemorrhage, and bronchial artery embolisation",
                "Massive and submassive pulmonary embolism; RV failure and thrombolysis criteria",
                "Acute decompensated pulmonary hypertension and pulmonary hypertensive crisis",
                "Pleural effusions, empyema, and pneumothorax",
            ],
        ),
        (
            "3.1-card",
            "3.1b",
            "Acute cardiac conditions (ACS, cardiogenic shock, myocarditis, endocarditis, aortic dissection, tamponade)",
            [
                "Acute coronary syndromes (STEMI/NSTEMI), mechanical complications (VSR, papillary muscle rupture)",
                "Cardiogenic shock, acute decompensated heart failure, and valvular emergencies",
                "Myocarditis, pericarditis, and cardiac tamponade",
                "Acute aortic syndromes (Type A and Type B aortic dissection)",
                "Infective endocarditis and tachy/bradyarrhythmias on ICU",
            ],
        ),
        (
            "3.1-endo",
            "3.1c",
            "Endocrine & metabolic emergencies (DKA, HHS, adrenal crisis, thyroid storm, myxoedema, DI/SIADH)",
            [
                "Diabetic ketoacidosis (DKA), hyperosmolar hyperglycaemic state (HHS), and euglycaemic DKA",
                "Starvation ketosis vs alcoholic ketoacidosis vs DKA",
                "Thyroid storm and myxoedema coma",
                "Acute adrenal crisis and phaeochromocytoma crisis",
                "Cranial and nephrogenic diabetes insipidus, SIADH, and cerebral salt wasting",
            ],
        ),
        (
            "3.1-haem",
            "3.1d",
            "Haematological & oncological emergencies (TTP/HUS/DIC, HLH, TLS, HIT, neutropenic sepsis, iron studies)",
            [
                "Thrombotic microangiopathies: TTP (ADAMTS13), HUS, and disseminated intravascular coagulation (DIC)",
                "Haemophagocytic lymphohistiocytosis (HLH / MAS) and hyperinflammatory states",
                "Tumour lysis syndrome (TLS) and hyperleukocytosis; rasburicase & G6PD check",
                "Heparin-induced thrombocytopenia (HIT 4Ts score & non-heparin anticoagulants)",
                "Neutropenic sepsis, sickle cell acute chest syndrome, and interpretation of iron studies",
            ],
        ),
        (
            "3.1-rheum",
            "3.1e",
            "Autoimmune, vasculitic & multisystem disorders (ANCA vasculitis, anti-GBM, CAPS, rhabdomyolysis)",
            [
                "ANCA-associated vasculitis (GPA/MPA/EGPA) and pulmonary-renal syndromes",
                "Anti-GBM (Goodpasture) disease and catastrophic antiphospholipid syndrome (CAPS)",
                "Severe rhabdomyolysis: causes, AKI prevention, and electrolyte complications",
                "Toxic shock syndrome (staphylococcal/streptococcal) and severe skin failure (SJS/TEN)",
            ],
        ),
    ]

    for sec in sections:
        code = sec["code"]
        domain_id = f"D{sec['domainNum']}"
        hillos = hillo_map.get(code, [5, 6])

        if code == "3.1":
            for tid, dcode, title, subs in SPLIT_3_1:
                overlap, rationale = FRCA_CLASSIFICATION[tid]
                ex_note = EXAMINER_FLAGS.get(tid)
                topics.append(
                    {
                        "id": tid,
                        "domainId": "D3",
                        "code": dcode,
                        "title": title,
                        "hilloIds": hillos,
                        "subtopics": subs,
                        "frcaOverlap": overlap,
                        "frcaRationale": rationale,
                        "examinerFlag": bool(ex_note),
                        **({"examinerNote": ex_note} if ex_note else {}),
                    }
                )
            continue

        # Normalise code keys (some PDF subheadings have slight differences)
        tid = code
        overlap, rationale = FRCA_CLASSIFICATION.get(
            tid, ("partial", "Core ICM syllabus competency; review in ICU context.")
        )
        ex_note = EXAMINER_FLAGS.get(tid)
        subtopics = compress_bullets(sec["raw_lines"])
        if not subtopics:
            subtopics = [sec["title"]]

        if tid == "5.4":
            # 5.4 in the 2022 PDF merges 5.5 (bronchoscopy & BAL) bullets; separate them so 5.5 gets its Examiner Flag & ficm-unique tag
            suction_subs = ["Symptoms, signs and causes of acute airway insufficiency and indications for endotracheal suction"]
            bronch_subs = [
                b for b in subtopics
                if any(k in b.lower() for k in ("bronchoscop", "bal", "endoscope", "sputum clearance", "tube position"))
            ] or [
                "Bronchoscopic appearance of the upper and lower airways",
                "Method of bronchoscopy via an endotracheal tube and double-lumen tube check",
                "Methods of broncho-alveolar lavage (BAL) in an intubated patient",
                "Therapeutic bronchoscopy for sputum clearance and management of complications",
            ]
            topics.append(
                {
                    "id": "5.4",
                    "domainId": "D5",
                    "code": "5.4",
                    "title": sec["title"],
                    "hilloIds": hillo_map.get("5.4", [10]),
                    "subtopics": suction_subs,
                    "frcaOverlap": FRCA_CLASSIFICATION["5.4"][0],
                    "frcaRationale": FRCA_CLASSIFICATION["5.4"][1],
                    "examinerFlag": False,
                }
            )
            topics.append(
                {
                    "id": "5.5",
                    "domainId": "D5",
                    "code": "5.5",
                    "title": "Performs fibreoptic bronchoscopy and BAL in the intubated patient",
                    "hilloIds": hillo_map.get("5.5", [5]),
                    "subtopics": bronch_subs,
                    "frcaOverlap": FRCA_CLASSIFICATION["5.5"][0],
                    "frcaRationale": FRCA_CLASSIFICATION["5.5"][1],
                    "examinerFlag": True,
                    "examinerNote": EXAMINER_FLAGS["5.5"],
                }
            )
            continue

        topics.append(
            {
                "id": tid,
                "domainId": domain_id,
                "code": code,
                "title": sec["title"],
                "hilloIds": hillos,
                "subtopics": subtopics,
                "frcaOverlap": overlap,
                "frcaRationale": rationale,
                "examinerFlag": bool(ex_note),
                **({"examinerNote": ex_note} if ex_note else {}),
            }
        )
        if tid == "7.5":
            topics.append(
                {
                    "id": "7.6",
                    "domainId": "D7",
                    "code": "7.6",
                    "title": "Co-ordinates patient follow up in hospital (outreach & tracheostomy step-down)",
                    "hilloIds": hillo_map.get("7.6", [1, 8, 9]),
                    "subtopics": [
                        "Follow-up of patients after ICU discharge to the ward and critical care outreach",
                        "Care of tracheostomy outside the ICU and elective decannulation pathways",
                        "Risk factors for post-ICU mortality or unplanned readmission and their minimisation",
                    ],
                    "frcaOverlap": FRCA_CLASSIFICATION["7.6"][0],
                    "frcaRationale": FRCA_CLASSIFICATION["7.6"][1],
                    "examinerFlag": False,
                }
            )
            topics.append(
                {
                    "id": "7.7",
                    "domainId": "D7",
                    "code": "7.7",
                    "title": "Co-ordinates patient follow up and rehabilitation after hospital discharge (NICE CG83)",
                    "hilloIds": hillo_map.get("7.7", [1, 8, 9]),
                    "subtopics": [
                        "NICE CG83 rehabilitation after critical illness: structured follow-up at 2–3 months",
                        "Screening for PTSD, anxiety, depression, cognitive impairment and ICU-acquired weakness",
                        "Long-term home ventilation pathways and family/carer support",
                    ],
                    "frcaOverlap": FRCA_CLASSIFICATION["7.7"][0],
                    "frcaRationale": FRCA_CLASSIFICATION["7.7"][1],
                    "examinerFlag": False,
                }
            )

    # Add Basic Sciences structured topics (covering every section on pages 62-66)
    BASIC_SCIENCE_TOPICS = [
        (
            "BS-ANAT-RESP",
            "BS.1",
            "Anatomy: Respiratory tract, thorax, thoracic inlet, diaphragm & paediatric airway differences",
            [5, 6, 10, 13],
            [
                "Mouth, nose, pharynx, larynx, trachea, bronchial tree & paediatric anatomical differences",
                "Pleura, mediastinum, thoracic inlet, 1st rib, diaphragm & respiratory muscle innervation",
                "CXR anatomical landmarks and lung segmental anatomy",
            ],
        ),
        (
            "BS-ANAT-CV",
            "BS.2",
            "Anatomy: Heart, conducting system, coronary/great vessels & foetal circulation",
            [5, 6, 14],
            [
                "Cardiac chambers, valves, coronary arteries, conducting system & pericardium",
                "Great vessels, central/peripheral veins & arteries, congenital variants & foetal circulation",
            ],
        ),
        (
            "BS-ANAT-NEURO",
            "BS.3",
            "Anatomy: Brain, cerebral blood supply, CSF, spinal cord, cranial & peripheral nerves",
            [6, 10, 12],
            [
                "Circle of Willis, cerebral venous drainage, CSF production/flow & blood-brain barrier",
                "Spinal cord tracts, meninges, vertebral column & C-spine trauma radiology landmarks",
                "Cranial nerves (brainstem death relevance), autonomic nervous system & plexuses",
            ],
        ),
        (
            "BS-ANAT-SURF",
            "BS.4",
            "Anatomy: Surface landmarks for CVC, chest drains, surgical airway, pericardiocentesis & abdomen",
            [5, 6, 10],
            [
                "Anterior triangle of neck, femoral triangle & antecubital fossa landmarks",
                "Cricothyroidotomy/tracheostomy, triangle of safety (chest drain) & pericardiocentesis",
                "Gross anatomy and blood supply of abdominal organs & abdominal wall",
            ],
        ),
        (
            "BS-PHYS-CELL",
            "BS.5",
            "Physiology & Biochemistry: Acid-base buffers, body fluids, haematology, immunology & muscle/NMJ",
            [5, 6],
            [
                "Acid-base balance, Henderson-Hasselbalch, Stewart strong-ion approach & electrolytes",
                "Capillary Starling forces, oncotic pressure, osmolarity/osmolality & special fluids (CSF/pleural)",
                "Haemoglobin variants, coagulation cascade, innate/adaptive immunity & neuromuscular junction",
            ],
        ),
        (
            "BS-PHYS-RESP",
            "BS.6",
            "Physiology: O2/CO2 transport, oxygen delivery (DO2/VO2), V/Q & IPPV/PEEP cardio-respiratory interactions",
            [5, 6, 10],
            [
                "Oxygen cascade, oxyhaemoglobin dissociation curve, DO2/VO2 equations & oxygen extraction",
                "CO2 carriage (bicarbonate, carbamino, Haldane effect) & respiratory quotient",
                "V/Q mismatch, shunt, dead space, hypoxic pulmonary vasoconstriction & PEEP/IPPV effects",
            ],
        ),
        (
            "BS-PHYS-CV",
            "BS.7",
            "Physiology: Cardiac cycle, pressure-volume loops, Guyton venous return & shock haemodynamics",
            [5, 6, 14],
            [
                "Cardiac action potentials, excitation-contraction coupling & pressure-volume loops",
                "Guyton venous return (MSFP), Starling curve, coronary perfusion & microcirculation",
            ],
        ),
        (
            "BS-PHYS-RENAL",
            "BS.8",
            "Physiology: Renal blood flow, GFR, tubular handling, fluid/electrolyte balance & AKI pathophysiology",
            [6],
            [
                "Renal autoregulation, tubuloglomerular feedback, GFR & plasma clearance equations",
                "Loop of Henle, distal tubule/collecting duct, RAAS, ADH & acid-base excretion",
                "Pathophysiology of pre-renal, intrinsic, post-renal AKI and rhabdomyolysis",
            ],
        ),
        (
            "BS-PHYS-NEURO",
            "BS.9",
            "Physiology: ICP, Monro-Kellie doctrine, cerebral autoregulation, spinal shock & pain pathways",
            [6, 12],
            [
                "Monro-Kellie doctrine, CPP = MAP - ICP, CO2/O2 reactivity & pressure autoregulation",
                "Spinal cord injury syndromes, autonomic dysreflexia & nociceptive/neuropathic pathways",
            ],
        ),
        (
            "BS-PHYS-GI",
            "BS.10",
            "Physiology & Metabolism: Hepatic function, gut motility, stress response, starvation & thermoregulation",
            [6],
            [
                "Hepatic blood supply, synthetic/metabolic/detoxification functions & LFT interpretation",
                "Metabolic response to trauma/sepsis, starvation vs refeeding physiology & trace elements",
                "Body temperature regulation, hypothermia and hyperthermia syndromes",
            ],
        ),
        (
            "BS-PHYS-ENDO",
            "BS.11",
            "Physiology: Adrenal, thyroid, parathyroid/calcium, pancreas & maternal physiology of pregnancy",
            [5, 6],
            [
                "HPA axis, cortisol/aldosterone, catecholamines, insulin/glucagon & stress hyperglycaemia",
                "Thyroid hormone axis and PTH/vitamin D/calcitonin calcium homeostasis",
                "Cardiorespiratory, haematological and renal physiological changes of pregnancy",
            ],
        ),
        (
            "BS-PHARM-CHEM",
            "BS.12",
            "Pharmacology: Physicochemistry, receptor dynamics, Michaelis-Menten kinetics & enzyme induction/inhibition",
            [6, 10],
            [
                "pKa/ionisation, partition coefficients, protein binding & stereoisomerism",
                "Agonists/antagonists/partial/inverse agonists, second messengers & ion channels",
                "Zero vs first-order kinetics, Michaelis-Menten, CYP450 inducers/inhibitors & drug interactions",
            ],
        ),
        (
            "BS-PHARM-PK",
            "BS.13",
            "Pharmacology: ICU Pharmacokinetics/Pharmacodynamics, organ failure & CRRT drug clearance",
            [6],
            [
                "Vd expansion in sepsis/oedema, hypoalbuminaemia & augmented renal clearance (ARC)",
                "Antibiotic PK/PD targets: time-dependent (fT>MIC), concentration-dependent (Cmax/MIC, AUC/MIC)",
                "Effects of AKI, hepatic failure and CRRT (sieving coefficient, protein binding) on dosing",
            ],
        ),
        (
            "BS-PHARM-SYST",
            "BS.14",
            "Systemic Pharmacology: ICU sedatives, vasoactives, antimicrobials, anticoagulants & immunosuppressants",
            [6, 10],
            [
                "Dexmedetomidine, propofol, midazolam, ketamine, opioids & neuromuscular blockers",
                "Noradrenaline, adrenaline, vasopressin, milrinone, levosimendan, amiodarone & antihypertensives",
                "Antimicrobials (incl. oseltamivir, antifungals), anticoagulants/reversal, steroids & immunosuppressants",
            ],
        ),
        (
            "BS-PHYS-MEAS",
            "BS.15",
            "Physics & Clinical Measurement: Gas laws, flow, transducers/damping, capnography, oximetry & ultrasound",
            [6, 10],
            [
                "Gas laws, Poiseuille/Bernoulli, humidity, latent heat & pneumotachographs",
                "Arterial transducers, natural frequency, resonance & damping (square-wave test)",
                "Capnography, pulse oximetry, blood gas electrodes, cardiac output measurement & electrical safety",
            ],
        ),
        (
            "BS-STATS",
            "BS.16",
            "Research & Statistics: Trial design, power, parametric/non-parametric tests, CIs, Type I/II errors & meta-analysis",
            [3],
            [
                "RCT/cohort/case-control design, bias, blinding, intention-to-treat & power/sample size",
                "Parametric vs non-parametric distributions, central tendency, variability & confidence intervals",
                "Hypothesis testing, p-values, Type I/II errors, NNT/ARR/OR/RR & forest plots/meta-analysis",
            ],
        ),
    ]

    for tid, dcode, title, hillos, subs in BASIC_SCIENCE_TOPICS:
        overlap, rationale = FRCA_CLASSIFICATION[tid]
        ex_note = EXAMINER_FLAGS.get(tid)
        topics.append(
            {
                "id": tid,
                "domainId": "BS",
                "code": dcode,
                "title": title,
                "hilloIds": hillos,
                "subtopics": subs,
                "frcaOverlap": overlap,
                "frcaRationale": rationale,
                "examinerFlag": bool(ex_note),
                **({"examinerNote": ex_note} if ex_note else {}),
            }
        )

    return topics


def main():
    hillo_map = parse_hillo_map()
    cleaned = clean_pdf_lines()
    topics = extract_domain_topics(cleaned, hillo_map)

    data = {
        "version": "FFICM Syllabus v1.0 (March 2022) + 2021 ICM Curriculum (14 HiLLOs)",
        "sourceUrl": "https://www.ficm.ac.uk/sites/ficm/files/documents/2022-03/FFICM%20Exam%20Syllabus%20v1.0%20March%202022.pdf",
        "domains": DOMAINS,
        "hillos": HILLOS,
        "topics": topics,
    }
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

    counts = {}
    ex_count = 0
    for t in topics:
        counts[t["frcaOverlap"]] = counts.get(t["frcaOverlap"], 0) + 1
        if t["examinerFlag"]:
            ex_count += 1
    print(f"Wrote {len(topics)} topics across {len(DOMAINS)} domains to {OUT_PATH}")
    print("FRCA overlap breakdown:", counts)
    print("Examiner flagged topics:", ex_count)


if __name__ == "__main__":
    main()
