"""Pair Adaption's Odia translation with the English source by translation_join_id.
Writes data/eval_set.jsonl (usable pairs) and data/adaption/translation_qc.json (what was dropped and why)."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
import os as _os; DATA = root / _os.getenv('DATA_DIR', 'data')
src = {}
for l in (DATA / 'adaption/mcq_en.jsonl').read_text().splitlines():
    r = json.loads(l); src[r['prompt'].strip()] = r
rows = [json.loads(l) for l in (DATA / 'adaption/mcq_or.jsonl').read_text().splitlines() if l.strip()]
by_join = {}
for r in rows: by_join.setdefault(r['translation_join_id'], {})[r['target_language_code']] = r
L = {'A': 0, 'B': 1, 'C': 2, 'D': 3}
def parse(prompt):
    parts = re.split(r'\n?\(([ABCD])\)\s*', prompt.strip())
    q, opts = parts[0].strip(), {}
    for i in range(1, len(parts) - 1, 2): opts[parts[i]] = parts[i + 1].strip()
    return q, [opts.get(k) for k in 'ABCD']
items, qc = [], {'pairs': 0, 'unpaired': 0, 'parse_fail': 0, 'duplicate_options': [], 'answer_letter_changed': 0}
for j, g in by_join.items():
    if 'original' not in g or 'or' not in g: qc['unpaired'] += 1; continue
    qc['pairs'] += 1
    en = src.get(g['original']['original_prompt'].strip())
    oq, oo = parse(g['or']['original_prompt'])
    m = re.match(r'\(([ABCD])\)', g['or']['original_completion'].strip())
    if not en or None in oo or not oq or not m: qc['parse_fail'] += 1; continue
    eq, eo = parse(en['prompt']); ans = L[re.match(r'\(([ABCD])\)', en['completion']).group(1)]
    if L[m.group(1)] != ans: qc['answer_letter_changed'] += 1; continue
    if len(set(oo)) < 4: qc['duplicate_options'].append({'id': en['id'], 'en': eo, 'or': oo}); continue
    items.append({'id': en['id'], 'en': {'question': eq, 'options': eo}, 'or': {'question': oq, 'options': oo}, 'answer': ans})
items.sort(key=lambda x: int(x['id'].split('-')[-1]))
(DATA / 'eval_set.jsonl').write_text(''.join(json.dumps(i, ensure_ascii=False) + '\n' for i in items))
qc['usable'] = len(items)
(DATA / 'adaption/translation_qc.json').write_text(json.dumps(qc, ensure_ascii=False, indent=1))
print({k: (len(v) if isinstance(v, list) else v) for k, v in qc.items()})
