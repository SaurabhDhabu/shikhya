# Shikhya (ଶିକ୍ଷା)

**We measured how much worse an AI answers science questions in Odia than in English. Shikhya uses Adaption-built Odia data to close that gap, and sends every AI call through Prune so each answer comes with a signed cost receipt.**

Live: https://shikhya.vercel.app · HackOdisha 6.0 · Open track + Best Use of Adaption + Best Use of Prune + ArgosX Most Secure Build

---

## The problem

Many Odisha students study science in Odia medium. More and more of them ask AI for help with their doubts. But nobody checks whether the AI is as good in Odia as it is in English, so the student can't tell when it is wrong.

So we measured it ourselves. We took 297 science MCQs, gave the same small model the English and the Odia versions, and scored both against the same answer key. The answer key doesn't change when the language does, so scoring needed no Odia-speaking grader.

## Measured results

Every number below comes from `data/results/*.json`, `data/adaption/translation_qc.json` or `app/data/results.json`. The `/proof` page reads the same files.

| ID | What it measures | Result |
|---|---|---|
| **E1** | Same 297 MCQs, English vs Odia. `gpt-4o-mini` via Prune, temperature 0 | **English 96.6% · Odia 76.4%** (a 20.2-point gap) |
| QC | Adaption translation of the 300 source MCQs into Odia | 300 translated, 300 paired, 0 parse failures, **0 answer keys changed**, 3 dropped for duplicate options → **297 usable** |
| E2 (first run) | Odia with the top-3 rows of Adaption-invented Odia notes as context, naive keyword retrieval | 76.8%: **no meaningful gain** over 76.4% |
| **E2** | The same eval after fixing the retrieval tokenizer (see Limitations) | **{{E2_ACC}}** |
| **E4** | Translation fidelity: the Odia is back-translated to English and `gpt-4.1` judges whether the meaning is unchanged | **{{E4_FIDELITY}}** faithful. On faithful items only, the English-vs-Odia gap is **{{E4_FAITHFUL_GAP}}** |
| Cost | Prune-reported spend for both E1 runs (594 calls) | **≈ $0.014** total. The Odia run cost about 2.4x the English run for the same questions ($0.0098 vs $0.0040) |

How to read this: E1 is the gap. QC shows the gap isn't caused by broken answer keys. E4 separates translation noise from real model weakness. E2 shows whether Adaption's Odia data closes the gap. We report E2 exactly as measured, and the first run, which showed no gain, stays in this table.

## How it works

```
SciQ (AllenAI), 300 public science MCQs, English
        │  pipeline/build_source.py (deterministic option shuffle)
        ▼
Adaption: upload_file (raw) → translate(languages=["or"])      ── estimate first
        │  data/adaption/mcq_or.jsonl
        ▼
QC: pair EN↔OR by translation_join_id; drop duplicate-option rows; check answer letters
        │  data/eval_set.jsonl (297) + data/adaption/translation_qc.json
        ▼
Eval through Prune (OpenAI SDK, base_url = api.withprune.com/v1)
        │  E1 en vs or · E2 or + context · E4 back-translation fidelity
        ▼
Adaption: invent() 2,000-row Odia science explanation dataset   ── estimate first
          invent() 1,500-row Odia science glossary dataset (in progress)
        │  data/odia_context.jsonl
        ▼
App (Next.js on Vercel): /ask answers Odia doubts grounded in those rows,
/practice serves the 297 Odia MCQs, /proof shows every number above.
Every LLM call goes through Prune and returns a signed receipt.
```

### The app

| Page | What it does |
|---|---|
| `/ask` | Type a science doubt in Odia (one-tap samples included). Choose **grounded** (retrieves Adaption-invented Odia notes) or **Compare**, which runs the plain model and the grounded model side by side. Each answer shows a Prune chip with the cost in ₹, cache status and the signed receipt. |
| `/practice` | One Odia MCQ at a time from the 297-question eval set, with an **English** toggle to see the original side by side, plus an AI explanation in Odia. |
| `/proof` | Judge-facing: E1–E5 read straight from `app/data/results.json` (anything not yet measured shows *pending*), translation QC, Prune totals, and a live link to the photosynthesis compare example. |

## Sponsor usage, with the exact calls

### Adaption: translate and invent (`pipeline/adaption_jobs.py`, `pipeline/invent_glossary.py`)

Python SDK `adaption` 0.21.0, key `ADAPTION_API_KEY`. Every job is priced with `estimate=True` before it runs.

```python
from adaption import Adaption
c = Adaption()

# 1. Upload the English MCQs as-is (raw mode, prompt/completion columns)
res = c.datasets.upload_file("data/adaption/mcq_en.jsonl", name="shikhya-mcq-en",
                             processing_mode="raw",
                             column_mapping={"prompt": "prompt", "completion": "completion"})
c.datasets.wait_for_completion(dataset_id, timeout=900)

# 2. Translate to Odia: estimate first, then run
c.datasets.translate(dataset_id, sample_rate=1.0, languages=["or"], estimate=True)
r = c.datasets.translate(dataset_id, sample_rate=1.0, languages=["or"], estimate=False)

# 3. Invent a 2,000-row Odia science explanation dataset: estimate first, then run
c.datasets.invent(name="shikhya-odia-explain", training_type="instruction_dataset",
                  rows=2000, dataset_prompt=INVENT_PROMPT, estimate=True)
c.datasets.invent(..., estimate=False)

# 4. Wait and download
c.datasets.wait_for_completion(did, timeout=3600)
c.datasets.download(did, file_format="jsonl").write_to_file("data/adaption/odia_explain.jsonl")
```

- **Translate**: 300 MCQs → Odia (`or`). Each row has the question and options in the prompt and the answer letter in the completion, so we can check that the answer key survived translation (it did: 0 changed).
- **Invent #1 (done)**: 2,000 Odia instruction/response rows. Each is a student's doubt or MCQ in Odia, answered step by step in simple Odia, with the standard Odia science term followed by the English term in brackets.
- **Invent #2 (in progress)**: a 1,500-row Odia science **glossary**. It targets the failure we actually saw: the model misreads Odia technical terms that look like everyday words, for example ପ୍ରକାଶ ସଂଶ୍ଳେଷଣ (photosynthesis) read as something about light, i.e. optics.

### Prune: every LLM call (`app/lib/llm.ts`, `pipeline/eval_*.py`)

```ts
const client = new OpenAI({ apiKey: process.env.PRUNE_API_KEY,
                            baseURL: "https://api.withprune.com/v1" });
const resp = await client.chat.completions.create({ model: "gpt-4o-mini", messages });
const prune = resp.prune_metadata;   // passed to the UI untouched
```

- **No LLM call bypasses Prune**: not the app, not the evals, not subject tagging. The provider key lives in the Prune vault. Our server holds only `PRUNE_API_KEY`.
- Every response carries `prune_metadata`, which includes a **signed receipt**: `receipt_signature`, `receipt_signed_at`, `receipt_signing_key_id`, `receipt_request_id`, `receipt_request_sha256`, `receipt_response_sha256`, plus `cost_with_prune_usd`, `cost_without_prune_usd`, `cache_hit` and `provider`. The per-item receipts for every eval call are saved in `data/results/*.json`.
- **In the product**: under each answer, the Prune chip shows the cost converted to ₹, the provider, and an expandable signed receipt. If you ask the same doubt again, Prune serves an exact-cache hit and the chip shows **cache hit ₹0**.
- The eval spend came from Prune's metadata, not our own estimate: 594 calls, ≈ $0.014 for E1.

### ArgosX: Most Secure Build (`app/next.config.ts`, `app/lib/http.ts`, `app/lib/ratelimit.ts`)

- **Security headers on every route**: a strict CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`, no third-party origins), HSTS with preload, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, a locked-down `Permissions-Policy` (camera, microphone, geolocation, payment and USB all off), COOP/CORP `same-origin`, `poweredByHeader: false`, and no production source maps.
- **Strict input validation**: every API body is parsed with zod `.strict()`, so unknown keys are rejected. `questionId` must match `^[A-Za-z0-9_-]+$`. Questions are limited to 2–1000 chars. Bodies must be `application/json` and at most 8 KB.
- **Rate limiting**: per-IP fixed window, 20 requests/min per route, returning `429` with `Retry-After`. The IP is used only as an in-memory key and is never stored or logged.
- **No client secrets**: `PRUNE_API_KEY` is read only in `server-only` modules. API responses are `Cache-Control: no-store`. Errors return generic messages without stack traces or provider detail.
- **No accounts, no PII**: the app needs no login and collects no personal data. All question data is public.
- ArgosX scan of the deployed URL: {{ARGOSX_RESULT}}

## Run it

### Pipeline (Python 3)

```bash
cd pipeline
python3 -m venv .venv && source .venv/bin/activate
pip install adaption openai python-dotenv
# repo-root .env: ADAPTION_API_KEY=…  PRUNE_API_KEY=…  PRUNE_BASE_URL=https://api.withprune.com/v1  LLM_MODEL=gpt-4o-mini

python build_source.py                    # data/raw/sciq_test_*.json → data/source_en.jsonl (300 rows)
python adaption_jobs.py translate --estimate && python adaption_jobs.py translate
python build_eval_set.py                  # → data/eval_set.jsonl (297) + translation_qc.json
python eval_mcq.py --lang en              # E1 English
python eval_mcq.py --lang or              # E1 Odia
python adaption_jobs.py invent --estimate --rows 2000 && python adaption_jobs.py invent --rows 2000
python adaption_jobs.py fetch invent odia_explain.jsonl
python build_context.py                   # → data/odia_context.jsonl (+ copy into app/data)
python eval_mcq.py --lang or --context    # E2
JUDGE_MODEL=gpt-4.1 python eval_fidelity.py   # E4
python build_app_data.py                  # → app/data/questions.json
```

`data/raw/` holds the SciQ test split (rows 0–299) as fetched from the Hugging Face datasets-server rows API for `allenai/sciq`. Add `--retry-errors` to `eval_mcq.py` to re-run only failed items.

### App (Node 20+)

```bash
cd app
npm install
cp .env.example .env.local     # PRUNE_API_KEY, PRUNE_BASE_URL, LLM_MODEL
npm run dev                    # http://localhost:3000
```

Without `PRUNE_API_KEY`, the API returns a clearly labelled mock answer and makes no gateway call.

## Repo map

```
SPEC.md                         build plan and decisions
pipeline/
  build_source.py               SciQ → data/source_en.jsonl
  adaption_jobs.py              Adaption upload / translate / invent / fetch / status (estimate-first)
  invent_glossary.py            Adaption Invent #2: Odia science glossary (1,500 rows)
  build_eval_set.py             EN↔OR pairing + QC → data/eval_set.jsonl, translation_qc.json
  eval_mcq.py                   E1 / E2 MCQ accuracy through Prune (per-item receipts saved)
  eval_fidelity.py              E4 back-translation fidelity judge
  build_context.py              invented rows → data/odia_context.jsonl
  build_app_data.py             eval set → app/data/questions.json (subject tags via Prune)
data/
  source_en.jsonl, eval_set.jsonl, odia_context.jsonl
  adaption/                     raw Adaption outputs, translation_qc.json, job ids (state.json)
  results/                      per-run eval outputs (accuracy + every Prune receipt)
app/                            Next.js 16 + Tailwind
  app/ask, app/practice, app/proof, app/api/ask, app/api/explain
  lib/llm.ts                    Prune client (server-only)
  lib/retrieval.ts              keyword retrieval over Adaption Odia notes
  lib/http.ts, lib/ratelimit.ts zod parsing, size limits, rate limiting
  components/PruneChip.tsx      ₹ cost, cache hit, signed receipt
  data/results.json             the numbers /proof renders
```

## Honest limitations

- **One model, one dataset.** E1 uses `gpt-4o-mini` on 297 SciQ questions. SciQ is a general science set, not an Odisha board syllabus or an entrance-exam paper. The gap could be larger or smaller for other models and question styles.
- **Machine translation.** The Odia questions come from Adaption, not a human translator. E4 measures fidelity with an LLM judge, not an Odia teacher, and no Odia speaker has reviewed the data at scale.
- **Our first judge was wrong.** A weaker judge (`gpt-4o-mini`) marked correct standard Odia science terms as errors. For example, it read ଅମ୍ଳଜାନ (the textbook Odia term for oxygen) as "acid". We discarded that run and re-judged with `gpt-4.1`.
- **The first grounding run showed no gain.** With naive retrieval, Odia accuracy went from 76.4% to 76.8%, which is noise. One cause was our tokenizer: Python's `\w` doesn't match Odia vowel signs, so Odia words were split into fragments and retrieval matched almost nothing. We fixed it (Odia Unicode block plus IDF weighting) and re-ran: {{E2_ACC}}. Whatever that number is, it is what we measured.
- **No voice.** We planned spoken Odia doubts and spoken answers, but the speech provider we had access to didn't support Odia, so we cut the feature instead of shipping a Hindi stand-in.
- **No fine-tuning yet.** E3 (an Adaption AutoScientist LoRA) and E5 (explanation quality) were not run.
- **The rate limiter is in-memory**, so on serverless each instance keeps its own window.
- **We have no users yet.** We haven't measured any effect on students or schools.

## Credits and licence

- **SciQ** by the Allen Institute for AI (Welbl, Liu and Gardner, 2017), licensed **CC BY-NC 3.0**. The Odia translations and derived eval files in `data/` are derivatives and carry the same non-commercial terms.
- Odia translation and the invented Odia datasets: **Adaption** (adaptionlabs.ai).
- LLM gateway, cost receipts and caching: **Prune** (withprune.com).
- Security scanning: **ArgosX** (getargosx.com).
- Code licence: {{CODE_LICENCE}}
