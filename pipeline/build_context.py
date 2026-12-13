"""Adaption-invented Odia explanation rows -> data/odia_context.jsonl {prompt, completion} (used by E2 and the app's grounded mode)."""
import json, pathlib, shutil
root = pathlib.Path(__file__).resolve().parent.parent
src = root / 'data/adaption/odia_explain.jsonl'
rows = [json.loads(l) for l in src.read_text().splitlines() if l.strip()]
print('columns:', list(rows[0].keys()))
pick = lambda r, *ks: next((r[k] for k in ks if r.get(k)), '')
out = []
for r in rows:
    p = pick(r, 'enhanced_prompt', 'prompt', 'original_prompt', 'instruction', 'input')
    c = pick(r, 'enhanced_completion', 'completion', 'original_completion', 'response', 'output')
    if p and c: out.append({'prompt': p.strip(), 'completion': c.strip()})
dst = root / 'data/odia_context.jsonl'
dst.write_text(''.join(json.dumps(o, ensure_ascii=False) + '\n' for o in out))
shutil.copy(dst, root / 'app/data/odia_context.jsonl')
print(len(out), 'context rows; sample:', json.dumps(out[0], ensure_ascii=False)[:300])
