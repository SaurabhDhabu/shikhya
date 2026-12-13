"""MedMCQA ASHA-level candidates -> data/health/source_en.jsonl (single-answer, no year/statistics trivia, no 'rt'-dropped text artifacts)."""
import json, re, random, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
rows = [json.loads(l) for l in (root / 'data/health/candidates_raw.jsonl').read_text().splitlines() if l.strip()]
TRIVIA = re.compile(r'\b(19|20)\d\d\b|launched|initiative|year of|ratio|per 1000|per lakh|calculat|incidence|prevalence|sensitivity|specificity|NFHS|census|which of the following is not|all of the following except|except', re.I)
ARTIFACT = re.compile(r'\b(bih|bihs|impoant|airpo|inseed|ceain|paicular|paicularly|poion|shoer|aery|aeries|hea|suppo|repoed|repo|sho|sta|staed|staing|foy|pa|poal|expo|abo|aboion|quaer|depament|effo|thiy|foh|eah|nohern|sho-term|mos|pas|hus|ceified|conveed|inseion|sma|imm|aificial|shi|ve|feility|infeility|teiary|poable)\b')
def clean(r):
    text = r['question'] + ' ' + ' '.join(r['options'])
    return (r.get('choice_type') == 'single' and len(r['options']) == 4 and len(set(o.strip().lower() for o in r['options'])) == 4
            and not TRIVIA.search(r['question']) and not ARTIFACT.search(text) and len(r['question']) < 400)
keep = [r for r in rows if clean(r)]
# balance topics, validation first
keep.sort(key=lambda r: (r.get('split') != 'validation',))
by = {}
for r in keep: by.setdefault(r['topic'], []).append(r)
out, i = [], 0
while len(out) < 300 and any(by.values()):
    for t in sorted(by):
        if by[t] and len(out) < 300: out.append(by[t].pop(0))
random.Random(7).shuffle(out)
dst = root / 'data/health/source_en.jsonl'
dst.write_text(''.join(json.dumps({'id': r['id'], 'question': r['question'], 'options': r['options'], 'answer': r['answer_index'],
    'support': r.get('explanation') or '', 'topic': r['topic'], 'topics': r.get('topics', []), 'split': r.get('split'), 'source': r['source']}, ensure_ascii=False) + '\n' for r in out))
from collections import Counter
print('clean', len(keep), 'of', len(rows), '-> wrote', len(out)); print(Counter(r['topic'] for r in out)); print('validation rows', sum(r.get('split') == 'validation' for r in out))
for r in out[:6]: print('-', r['question'][:110], '|', r['options'][r['answer_index']])
