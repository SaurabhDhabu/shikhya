"""Adaption Invent for the ASHA pivot: (1) Odia ASHA training notes, (2) Odia community-health term glossary."""
import json, sys, pathlib
from dotenv import load_dotenv
root = pathlib.Path(__file__).resolve().parent.parent; load_dotenv(root / '.env')
from adaption import Adaption
c = Adaption(); st_f = root / 'data/adaption/state.json'; st = json.loads(st_f.read_text())
NOTES = ("Build an Odia (ଓଡ଼ିଆ) training dataset for ASHA (Accredited Social Health Activist) workers in rural Odisha, "
  "aligned with the National Health Mission ASHA training modules (Induction module, Modules 6 and 7, HBNC). "
  "Instruction: a practical question an ASHA worker would ask in simple Odia during a home visit or training, covering: antenatal care and "
  "danger signs in pregnancy, birth preparedness, institutional delivery, postnatal care, home-based newborn care, breastfeeding, "
  "newborn danger signs, low birth weight and keeping the baby warm, immunization schedule, diarrhoea with ORS and zinc, pneumonia signs in children, "
  "malaria (RDT, bed nets), tuberculosis (cough over two weeks, DOTS), anaemia and IFA tablets, nutrition, family planning, hygiene and sanitation. "
  "Response: a short, correct answer in simple Odia (3-6 sentences) that an ASHA can use, with the key English medical term in brackets once, "
  "and, whenever a danger sign is involved, a clear instruction to refer to the ANM, PHC or call 108 ambulance. "
  "Never give medicine doses beyond what an ASHA is trained to give (ORS, zinc, IFA, paracetamol per module), never diagnose; refer instead.")
GLOSS = ("Build an Odia (ଓଡ଼ିଆ) community-health vocabulary dataset for ASHA workers in Odisha. "
  "Instruction: one Odia health term exactly as used in Odisha health department and NHM Odia materials or spoken by rural families, "
  "e.g. ଗର୍ଭବତୀ, ପ୍ରସବ, ନବଜାତ ଶିଶୁ, ରକ୍ତହୀନତା, ଟୀକାକରଣ, ଝାଡ଼ା, ମ୍ୟାଲେରିଆ, ଯକ୍ଷ୍ମା. "
  "Response: the precise English medical term, then a one-line simple Odia definition, then one line on a commonly confused term or sign. "
  "Format: English term | Odia definition | commonly confused with. Cover a different term in every row: pregnancy, delivery, newborn, child illness, "
  "nutrition, communicable disease, family planning, danger signs, body parts and symptoms.")
est = '--estimate' in sys.argv
for key, name, rows, prompt in [('health_notes', 'shikhya-asha-notes', 1500, NOTES), ('health_glossary', 'shikhya-asha-glossary', 1000, GLOSS)]:
    r = c.datasets.invent(name=name, training_type='instruction_dataset', rows=rows, dataset_prompt=prompt, estimate=est)
    d = r.model_dump(); print(key, {k: d.get(k) for k in ['id', 'status', 'estimated_credits', 'available_credits']})
    if not est: st[key] = r.id; st_f.write_text(json.dumps(st, indent=2))
