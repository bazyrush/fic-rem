import json
raw = json.load(open('scripts/raw/cases_raw.json', encoding='utf-8'))
for i, c in enumerate(raw):
    ov = ''
    take = ''
    for k, v in c.get('subpages', {}).items():
        kl = k.lower()
        if 'overview' in kl:
            ov = v
        if 'take' in kl or 'key' in kl or 'summary' in kl:
            take = v
    if not ov:
        ov = c.get('mainText', '')
    print(f"{i:02d} | #{c['caseNumber']} | {c['pageTitle']} | kw={c['keywords']} | subs={list(c['subpages'].keys())} | ov_len={len(ov)} | take_len={len(take)}")
