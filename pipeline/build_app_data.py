"""eval_set.jsonl -> app/data/questions.json, with subject tags (Physics/Chemistry/Biology) from one LLM call per 50 items via Prune."""
import json, os, re, pathlib
from dotenv import load_dotenv
root = pathlib.Path(__file__).resolve().parent.parent; load_dotenv(root / '.env')
from openai import OpenAI
cli = OpenAI(base_url=os.environ['PRUNE_BASE_URL'], api_key=os.environ['PRUNE_API_KEY'])
items = [json.loads(l) for l in (root / 'data/eval_set.jsonl').read_text().splitlines() if l.strip()]
tags = {}
for i in range(0, len(items), 50):
    chunk = items[i:i + 50]
    listing = '\n'.join(f"{it['id']}: {it['en']['question']}" for it in chunk)
    r = cli.chat.completions.create(model=os.environ['LLM_MODEL'], temperature=0, response_format={'type': 'json_object'},
        messages=[{'role': 'system', 'content': 'Classify each science question as Physics, Chemistry or Biology (earth science/astronomy -> Physics). Return JSON {"<id>": "<subject>"} for every id.'},
                  {'role': 'user', 'content': listing}])
    tags.update(json.loads(r.choices[0].message.content))
out = [{'id': it['id'], 'subject': tags.get(it['id'], 'Biology') if tags.get(it['id']) in ('Physics', 'Chemistry', 'Biology') else 'Biology',
        'en': it['en'], 'or': it['or'], 'answer': it['answer']} for it in items]
(root / 'app/data/questions.json').write_text(json.dumps(out, ensure_ascii=False, indent=1))
from collections import Counter; print(len(out), Counter(o['subject'] for o in out))
