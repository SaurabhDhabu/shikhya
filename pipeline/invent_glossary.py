"""Adaption Invent #2: Odia science-term glossary (the measured failure mode is misreading Odia technical terms)."""
import json, sys, pathlib
from dotenv import load_dotenv
root = pathlib.Path(__file__).resolve().parent.parent; load_dotenv(root / '.env')
from adaption import Adaption
c = Adaption(); st_f = root / 'data/adaption/state.json'; st = json.loads(st_f.read_text())
P = ("Build an Odia (ଓଡ଼ିଆ) science vocabulary dataset for Class 6-12 biology, chemistry, physics and earth science. "
     "Instruction: one Odia scientific term exactly as written in Odisha state-board (BSE/CHSE) Odia-medium textbooks, e.g. ପ୍ରକାଶ ସଂଶ୍ଳେଷଣ, ଅମ୍ଳଜାନ, ଜୀବକୋଷ. "
     "Response: the precise English scientific term, then a one-line Odia definition, then one line on a commonly confused term "
     "(e.g. ପ୍ରକାଶ ସଂଶ୍ଳେଷଣ = Photosynthesis, not optics). Cover a different term in every row; prefer terms that look like everyday words.")
est = '--estimate' in sys.argv
r = c.datasets.invent(name='shikhya-odia-glossary', training_type='instruction_dataset', rows=1500, dataset_prompt=P, estimate=est)
d = r.model_dump(); print({k: d.get(k) for k in ['id', 'status', 'estimated_credits', 'available_credits', 'constraints_status']})
if not est: st['glossary'] = r.id; st_f.write_text(json.dumps(st, indent=2))
