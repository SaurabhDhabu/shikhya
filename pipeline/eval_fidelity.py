"""E4: is Adaption's Odia translation faithful? Back-translate each Odia MCQ to English and judge against the original (one call per item, via Prune).
Also splits E1: accuracy on faithful-only items, to separate translation noise from the model's Odia weakness."""
import json, os, pathlib, concurrent.futures as cf, time
from dotenv import load_dotenv
root = pathlib.Path(__file__).resolve().parent.parent; load_dotenv(root / '.env')
import os as _os; DATA = root / _os.getenv('DATA_DIR', 'data')
from openai import OpenAI
cli = OpenAI(base_url=os.environ['PRUNE_BASE_URL'], api_key=os.environ['PRUNE_API_KEY'])
items = [json.loads(l) for l in (DATA / 'eval_set.jsonl').read_text().splitlines() if l.strip()]
fmt = lambda q: q['question'] + '\n' + '\n'.join(f'{"ABCD"[i]}) {o}' for i, o in enumerate(q['options']))
SYS = ('You check translation quality. First translate the Odia multiple-choice question back to English literally. '
       'Then compare with the ORIGINAL English. faithful=true only if the question meaning and all four options keep the same meaning '
       'Judge MEANING only, as an expert Odia-English ' + ('health' if _os.getenv('DOMAIN')=='health' else 'science') + ' translator. Paraphrase, word order, singular/plural, and standard Odia science coinages (e.g. ଅମ୍ଳଜାନ = oxygen, ଉଦଜାନ = hydrogen) are faithful. '
       'Unfaithful only if a reader would answer differently: a changed scientific concept, a lost negation, a wrong option, or two options merging. '
       'Return JSON {"back_translation": str, "faithful": bool, "issue": str}.')
def judge(it):
    for t in range(6):
        try:
            r = cli.chat.completions.create(model=os.getenv('JUDGE_MODEL', os.environ['LLM_MODEL']), temperature=0, response_format={'type': 'json_object'},
                messages=[{'role': 'system', 'content': SYS}, {'role': 'user', 'content': f"ORIGINAL ENGLISH:\n{fmt(it['en'])}\n\nODIA:\n{fmt(it['or'])}"}])
            j = json.loads(r.choices[0].message.content); j['id'] = it['id']; return j
        except Exception as e:
            time.sleep(15 if '429' in str(e) else 3)
    return {'id': it['id'], 'error': True}
with cf.ThreadPoolExecutor(2) as ex: res = list(ex.map(judge, items))
ok = [r for r in res if not r.get('error')]
faithful = {r['id'] for r in ok if r.get('faithful')}
def acc_on(f, ids):
    d = {x['id']: x for x in json.load(open(DATA / 'results' / f))['items']}
    xs = [d[i] for i in ids if i in d]; return sum(x['pred'] == x['answer'] for x in xs) / len(xs), len(xs)
en_f, n_f = acc_on('en_openai-gpt-4o-mini.json', faithful); or_f, _ = acc_on('or_openai-gpt-4o-mini.json', faithful)
out = {'n_judged': len(ok), 'errors': len(res) - len(ok), 'faithful': len(faithful), 'fidelity_pct': len(faithful) / len(ok),
       'e1_on_faithful': {'n': n_f, 'en_acc': en_f, 'or_acc': or_f}, 'items': res}
(root / f"data/results/e4_fidelity_{os.getenv('JUDGE_MODEL', os.environ['LLM_MODEL']).replace('/', '-')}.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print({k: v for k, v in out.items() if k != 'items'})
