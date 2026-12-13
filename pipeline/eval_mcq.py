"""E1/E2: MCQ accuracy via Prune. Usage:
  python eval_mcq.py --lang en|or [--context] [--limit N] [--model gpt-4o-mini]
Reads data/eval_set.jsonl (built by build_eval_set.py): {id, en:{question,options}, or:{question,options}, answer}.
Writes data/results/<tag>.json with per-item predictions + accuracy + summed prune cost."""
import json, os, re, sys, pathlib, argparse, concurrent.futures as cf, time
from dotenv import load_dotenv
root = pathlib.Path(__file__).resolve().parent.parent; load_dotenv(root / '.env')
import os as _os; DATA = root / _os.getenv('DATA_DIR', 'data')
from openai import OpenAI
ap = argparse.ArgumentParser(); ap.add_argument('--lang', required=True); ap.add_argument('--context', action='store_true')
ap.add_argument('--limit', type=int, default=0); ap.add_argument('--retry-errors', action='store_true'); ap.add_argument('--hints', action='store_true'); ap.add_argument('--model', default=os.getenv('LLM_MODEL', 'gpt-4o-mini'))
a = ap.parse_args()
cli = OpenAI(base_url=os.getenv('PRUNE_BASE_URL', 'https://api.withprune.com/v1'), api_key=os.environ['PRUNE_API_KEY'])
items = [json.loads(l) for l in (DATA / 'eval_set.jsonl').read_text().splitlines() if l.strip()]
if a.limit: items = items[:a.limit]
ctx_rows = []
if a.context:
    p = DATA / 'odia_context.jsonl'
    ctx_rows = [json.loads(l) for l in p.read_text().splitlines() if l.strip()]
TOK = re.compile(r"[\w\u0B00-\u0B7F]+")
def toks(t): return {w for w in TOK.findall(t.lower()) if len(w) > 1}
import math
ctx_toks = [toks(r.get('prompt', '') + ' ' + r.get('completion', '')) for r in ctx_rows]
df = {}
for ts in ctx_toks:
    for w in ts: df[w] = df.get(w, 0) + 1
idf = {w: math.log((len(ctx_rows) + 1) / (c + 0.5)) for w, c in df.items()}
def top_ctx(q, k=3):
    qs = toks(q)
    sc = sorted(range(len(ctx_rows)), key=lambda i: -sum(idf.get(w, 0) for w in qs & ctx_toks[i]))
    return [ctx_rows[i] for i in sc[:k]]
LEX = json.loads((root / os.getenv('LEXICON', 'app/data/term_lexicon.json')).read_text()) if a.hints else {}
LEX_ORDER = sorted((t for t in LEX if len(t) >= 3), key=len, reverse=True)
def hints_for(text):
    found, low = [], text
    for t in LEX_ORDER:
        m = re.search(r'(?<![\u0B00-\u0B7F])' + re.escape(t), low)
        if m:
            found.append(f"{t} = {LEX[t]['en']}"); low = low.replace(t, ' ')
    return found[:8]
HEALTH = os.getenv('DOMAIN') == 'health'
SYS = {'en': f"Answer the multiple-choice {'health' if HEALTH else 'science'} question. Reply with only the letter A, B, C or D.",
       'or': ('ଏହି ବହୁବିକଳ୍ପ ସ୍ୱାସ୍ଥ୍ୟ ପ୍ରଶ୍ନର ଉତ୍ତର ଦିଅ।' if HEALTH else 'ଏହି ବହୁବିକଳ୍ପ ବିଜ୍ଞାନ ପ୍ରଶ୍ନର ଉତ୍ତର ଦିଅ।') + ' Reply with only the letter A, B, C or D.'}
DOM = 'health' if HEALTH else 'science'
def ask(it):
    q = it[a.lang]; body = q['question'] + '\n' + '\n'.join(f'{"ABCD"[i]}) {o}' for i, o in enumerate(q['options']))
    msgs = [{'role': 'system', 'content': SYS[a.lang]}]
    if a.context:
        ex = '\n\n'.join(f"Q: {r.get('prompt','')}\nA: {r.get('completion','')}" for r in top_ctx(body))
        msgs.append({'role': 'system', 'content': f'Reference Odia {DOM} notes:\n' + ex})
    if a.hints:
        h = hints_for(body)
        if h: msgs.append({'role': 'system', 'content': f'Odia {DOM} term hints (Odia = English): ' + '; '.join(h)})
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
tag = f"{a.lang}{'_ctx' if a.context else ''}{'_hints' if a.hints else ''}{os.getenv('CTX_TAG', '')}_{a.model.replace('/', '-')}"
prev_f = DATA / f'results/{tag}.json'
if a.retry_errors and prev_f.exists():
    prev = {x['id']: x for x in json.loads(prev_f.read_text())['items']}
    todo = [it for it in items if 'error' in prev.get(it['id'], {'error': 1})]
    print('retrying', len(todo))
    with cf.ThreadPoolExecutor(2) as ex: redo = {r['id']: r for r in ex.map(ask, todo)}
    res = [redo.get(it['id'], prev.get(it['id'])) for it in items]
else:
    with cf.ThreadPoolExecutor(2) as ex: res = list(ex.map(ask, items))
acc = sum(r['pred'] == r['answer'] for r in res) / len(res)
(DATA / 'results').mkdir(exist_ok=True)
(DATA / f'results/{tag}.json').write_text(json.dumps({'tag': tag, 'n': len(res), 'acc': acc, 'errors': sum('error' in r for r in res), 'items': res}, ensure_ascii=False, indent=1))
print(tag, 'n', len(res), 'acc', round(acc, 4), 'errors', sum('error' in r for r in res))
