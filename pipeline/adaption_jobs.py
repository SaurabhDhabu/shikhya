"""Shikhya x Adaption pipeline. Every step is estimate-first.
  python adaption_jobs.py translate --estimate   # price the Odia translation
  python adaption_jobs.py translate              # run it, download to data/adaption/
  python adaption_jobs.py invent --estimate|--rows N
  python adaption_jobs.py status <dataset_id>
State (dataset ids) is kept in data/adaption/state.json."""
import json, sys, pathlib, time
from dotenv import load_dotenv
root = pathlib.Path(__file__).resolve().parent.parent
import os as _os; DATA = root / _os.getenv('DATA_DIR', 'data')
load_dotenv(root / '.env')
from adaption import Adaption
c = Adaption()
out = DATA / 'adaption'; out.mkdir(parents=True, exist_ok=True)
state_f = out / 'state.json'
state = json.loads(state_f.read_text()) if state_f.exists() else {}
def save(): state_f.write_text(json.dumps(state, indent=2))
def dump(x): return x.model_dump() if hasattr(x, 'model_dump') else x
LET = 'ABCD'

def build_mcq_file():
    rows = [json.loads(l) for l in (DATA / 'source_en.jsonl').read_text().splitlines() if l.strip()]
    f = out / 'mcq_en.jsonl'
    with f.open('w') as w:
        for r in rows:
            prompt = r['question'] + '\n' + '\n'.join(f'({LET[i]}) {o}' for i, o in enumerate(r['options']))
            w.write(json.dumps({'id': r['id'], 'prompt': prompt, 'completion': f"({LET[r['answer']]}) {r['options'][r['answer']]}"}, ensure_ascii=False) + '\n')
    return f

def translate(estimate):
    if 'mcq_en' not in state:
        res = c.datasets.upload_file(build_mcq_file(), name='shikhya-mcq-en', processing_mode='raw',
                                     column_mapping={'prompt': 'prompt', 'completion': 'completion'})
        print('upload:', dump(res)); state['mcq_en'] = dump(res).get('dataset_id') or dump(res).get('id'); save()
        c.datasets.wait_for_completion(state['mcq_en'], timeout=900)
    r = c.datasets.translate(state['mcq_en'], sample_rate=1.0, languages=['or'], estimate=estimate)
    print('translate:', dump(r))
    if not estimate:
        state['mcq_or'] = r.dataset_id; save(); fetch('mcq_or', 'mcq_or.jsonl')

INVENT_PROMPT = (
  "Write instruction-response pairs in Odia (ଓଡ଼ିଆ) for Class 8-12 Odia-medium science students. "
  "Instruction: a student's science doubt or a multiple-choice science question (biology, chemistry, physics, earth science) written in Odia. "
  "Response: a short, correct, step-by-step explanation in simple Odia as a teacher would speak it, "
  "using the standard Odia science term with the English term in brackets the first time, ending with the final answer. "
  "No LaTeX; plain-text math. Keep responses under 150 words.")

def invent(estimate, rows):
    r = c.datasets.invent(name='shikhya-odia-explain', training_type='instruction_dataset', rows=rows,
                          dataset_prompt=INVENT_PROMPT, estimate=estimate)
    print('invent:', dump(r))
    if not estimate:
        state['invent'] = r.id; save()

def fetch(key, fname):
    did = state[key]; print('waiting for', did)
    st = c.datasets.wait_for_completion(did, timeout=3600); print('status:', dump(st))
    c.datasets.download(did, file_format='jsonl').write_to_file(str(out / fname)); print('saved', out / fname)

if __name__ == '__main__':
    cmd, est = sys.argv[1], '--estimate' in sys.argv
    if cmd == 'translate': translate(est)
    elif cmd == 'invent': invent(est, int(sys.argv[sys.argv.index('--rows') + 1]) if '--rows' in sys.argv else 1500)
    elif cmd == 'fetch': fetch(sys.argv[2], sys.argv[3])
    elif cmd == 'status': print(dump(c.datasets.get_status(sys.argv[2])))
