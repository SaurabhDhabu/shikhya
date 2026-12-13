"""Adaption glossary rows -> app/data/term_lexicon.json {odia_term: {en, def, confuse}} for the Term Lens."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
import sys
SRC = sys.argv[1] if len(sys.argv) > 1 else 'data/adaption/odia_glossary.jsonl'; DST = sys.argv[2] if len(sys.argv) > 2 else 'app/data/term_lexicon.json'
rows = [json.loads(l) for l in (root / SRC).read_text().splitlines() if l.strip()]
ODIA = re.compile(r'[଀-୿]')
lex, skipped = {}, 0
for r in rows:
    p, c = (r.get('enhanced_prompt') or '').strip(), (r.get('enhanced_completion') or '').strip()
    term = p if len(p.split()) <= 4 and not re.search(r'[?।]', p) else None
    if not term:
        m = re.search(r"['‘’\"]([଀-୿][଀-୿ ‌‍]{1,40})['‘’\"]", p)
        term = m.group(1).strip() if m else None
    parts = [s.strip() for s in c.split('|')] if '|' in c else None
    if parts and len(parts) >= 2:
        en, d, conf = parts[0], parts[1], (parts[2] if len(parts) > 2 else '')
    else:
        m = ODIA.search(c); en = c[:m.start()].strip() if m else ''; d = c[m.start():] if m else ''; conf = ''
    en = re.sub(r'^[\-\*\d\.\s:=]+|[\s:=\-]+$', '', en)
    if not term or not en or ODIA.search(en) or len(en) > 60 or len(term) < 2: skipped += 1; continue
    lex.setdefault(term, {'en': en, 'def': d[:220], 'confuse': conf[:200]})
(root / DST).write_text(json.dumps(lex, ensure_ascii=False, indent=0))
print(len(lex), 'terms, skipped', skipped)
for k in ['ପ୍ରକାଶ ସଂଶ୍ଳେଷଣ', 'ଅମ୍ଳଜାନ', 'ଜୀବକୋଷ', 'ଉଦଜାନ']: print(k, '->', lex.get(k, {}).get('en'))
