"""Convert SciQ (allenai/sciq, test split, CC BY-NC 3.0) rows into data/source_en.jsonl.
Options are shuffled deterministically; answer = index of the correct option."""
import json, glob, random, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
rows = []
for f in sorted(glob.glob(str(root / 'data/raw/sciq_test_*.json'))):
    for r in json.load(open(f))['rows']:
        rows.append((r['row_idx'], r['row']))
rows.sort(key=lambda x: x[0])
out = []
for idx, r in rows:
    opts = [r['correct_answer'], r['distractor1'], r['distractor2'], r['distractor3']]
    rnd = random.Random(idx); order = list(range(4)); rnd.shuffle(order)
    out.append({'id': f'sciq-test-{idx}', 'question': r['question'].strip(),
                'options': [opts[i].strip() for i in order], 'answer': order.index(0),
                'support': (r.get('support') or '').strip()})
(root / 'data/source_en.jsonl').write_text(''.join(json.dumps(o, ensure_ascii=False) + '\n' for o in out))
print(len(out), 'rows; answer dist', [sum(o['answer'] == k for o in out) for k in range(4)])
print(json.dumps(out[0], ensure_ascii=False)[:400])
