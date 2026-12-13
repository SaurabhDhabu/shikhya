"""E1/E2: MCQ accuracy via Prune. Usage:
  python eval_mcq.py --lang en|or [--context] [--limit N] [--model gpt-4o-mini]
Reads data/eval_set.jsonl (built by build_eval_set.py): {id, en:{question,options}, or:{question,options}, answer}.
Writes data/results/<tag>.json with per-item predictions + accuracy + summed prune cost."""
import json, os, re, sys, pathlib, argparse, concurrent.futures as cf, time
from dotenv import load_dotenv
root = pathlib.Path(__file__).resolve().parent.parent; load_dotenv(root / '.env')
from openai import OpenAI
ap = argparse.ArgumentParser(); ap.add_argument('--lang', required=True); ap.add_argument('--context', action='store_true')
ap.add_argument('--limit', type=int, default=0); ap.add_argument('--retry-errors', action='store_true'); ap.add_argument('--model', default=os.getenv('LLM_MODEL', 'gpt-4o-mini'))
a = ap.parse_args()
cli = OpenAI(base_url=os.getenv('PRUNE_BASE_URL', 'https://api.withprune.com/v1'), api_key=os.environ['PRUNE_API_KEY'])
items = [json.loads(l) for l in (root / 'data/eval_set.jsonl').read_text().splitlines() if l.strip()]
if a.limit: items = items[:a.limit]
ctx_rows = []
if a.context:
    p = root / 'data/odia_context.jsonl'
    ctx_rows = [json.loads(l) for l in p.read_text().splitlines() if l.strip()]
def top_ctx(q, k=3):
    qs = set(re.findall(r'\w+', q.lower()))
    sc = sorted(ctx_rows, key=lambda r: -len(qs & set(re.findall(r'\w+', (r.get('prompt', '') + ' ' + r.get('completion', '')).lower()))))
    return sc[:k]
SYS = {'en': 'Answer the multiple-choice science question. Reply with only the letter A, B, C or D.',
       'or': 'ଏହି ବହୁବିକଳ୍ପ ବିଜ୍ଞାନ ପ୍ରଶ୍ନର ଉତ୍ତର ଦିଅ। Reply with only the letter A, B, C or D.'}
def ask(it):
    q = it[a.lang]; body = q['question'] + '\n' + '\n'.join(f'{"ABCD"[i]}) {o}' for i, o in enumerate(q['options']))
    msgs = [{'role': 'system', 'content': SYS[a.lang]}]
    if a.context:
        ex = '\n\n'.join(f"Q: {r.get('prompt','')}\nA: {r.get('completion','')}" for r in top_ctx(body))
        msgs.append({'role': 'system', 'content': 'Reference Odia science notes:\n' + ex})
    msgs.append({'role': 'user', 'content': body})
    for t in range(6):
        try:
            r = cli.chat.completions.create(model=a.model, messages=msgs, temperature=0, max_tokens=5)
            txt = r.choices[0].message.content or ''; m = re.search(r'[ABCD]', txt.upper())
            meta = getattr(r, 'prune_metadata', None) or (r.model_extra or {}).get('prune_metadata')
            return {'id': it['id'], 'pred': 'ABCD'.index(m.group()) if m else -1, 'answer': it['answer'], 'raw': txt, 'prune': meta}
        except Exception as e:
            time.sleep(15 if '429' in str(e) else 2 * (t + 1)); err = str(e)
    return {'id': it['id'], 'pred': -1, 'answer': it['answer'], 'error': err}
tag = f"{a.lang}{'_ctx' if a.context else ''}_{a.model.replace('/', '-')}"
prev_f = root / f'data/results/{tag}.json'
if a.retry_errors and prev_f.exists():
    prev = {x['id']: x for x in json.loads(prev_f.read_text())['items']}
    todo = [it for it in items if 'error' in prev.get(it['id'], {'error': 1})]
    print('retrying', len(todo))
    with cf.ThreadPoolExecutor(2) as ex: redo = {r['id']: r for r in ex.map(ask, todo)}
    res = [redo.get(it['id'], prev.get(it['id'])) for it in items]
else:
    with cf.ThreadPoolExecutor(2) as ex: res = list(ex.map(ask, items))
acc = sum(r['pred'] == r['answer'] for r in res) / len(res)
(root / 'data/results').mkdir(exist_ok=True)
(root / f'data/results/{tag}.json').write_text(json.dumps({'tag': tag, 'n': len(res), 'acc': acc, 'errors': sum('error' in r for r in res), 'items': res}, ensure_ascii=False, indent=1))
print(tag, 'n', len(res), 'acc', round(acc, 4), 'errors', sum('error' in r for r in res))
