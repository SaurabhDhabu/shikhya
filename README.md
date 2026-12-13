<p align="center"><img src="app/public/brand/logo-lockup.png" alt="Shikhya (ଶିକ୍ଷା) logo: a diya with a saffron flame" width="520"></p>

# Shikhya (ଶିକ୍ଷା)

**An Odia AI tutor for ASHA workers that measures its own accuracy.**

ASHAs are Odisha's community health workers. Shikhya gives them a rule-based home-visit checklist, an adaptive Odia practice quiz and an Odia doubt desk. Before it answers anything, it measures how well the AI understands health questions in Odia, and it shows those numbers on a public proof page. When a question mentions a danger sign, the AI is switched off and fixed NHM referral steps are shown instead.

Live: https://shikhya.vercel.app · Repo: https://github.com/SaurabhDhabu/shikhya · HackOdisha 6.0 · Team NorthStar

---

## Why

- ASHAs learn and work in Odia. Most AI health help is built and tested in English.
- Published work shows the gap. On MILU (arXiv 2411.02538), a general-knowledge benchmark, GPT-4o-mini scores 70.5% in English and 47.3% in Odia. That is not a medical benchmark and not our measurement. We found no published Odia medical MCQ benchmark.
- So we measured it ourselves on ASHA-level health questions, and built the product around what we found.

## What it does

| Page | What it does | AI? |
|---|---|---|
| `/visit` | Home-visit checklist for three visit types: **pregnancy**, **newborn (0–42 days)** and **sick child (2 months–5 years)**. The ASHA ticks yes/no items and enters numbers (for example temperature). The result is **RED** (refer now, call 108), **AMBER** (ANM to review within 24 hours) or **GREEN**, using thresholds from NHM ASHA Modules 6–7, HBNC and IMNCI. It never diagnoses and never gives a medicine dose. **"Message for ANM"** builds a short summary to share on WhatsApp. It contains no name or personal data, and nothing leaves the phone unless she shares it. | **No.** Deterministic rules, 60 boundary tests |
| `/practice` | Adaptive Odia quiz on **293 ASHA-level questions** (from MedMCQA) across **11 topics**. It picks the weakest topic first and shows a topic-mastery panel. Progress is stored only in the browser (localStorage). **"Explain in Odia"** gives an AI explanation of the answer. | Only for "Explain in Odia" |
| `/ask` | Odia doubt desk. Answers are grounded on **1,500 Odia ASHA notes** generated with Adaption, and **Term Lens** highlights Odia health terms with their English meaning (489-term lexicon). Before any AI call, a deterministic danger-sign keyword check runs. If it finds a danger sign, **the AI is not used**: the page shows a red "Refer now / call 108" banner and fixed, back-translation-checked NHM referral steps (call 108 or go to the nearest facility, inform the ANM, and for a newborn keep the baby warm skin-to-skin). | Only when no danger sign is found |
| `/proof` | Every measurement below, read from `app/data/results.json`, plus data licences and which sponsor does what. | No |

Every LLM call goes through **Prune**. Under each AI answer a chip shows the cost and an expandable **signed receipt**.

## Measurements

All numbers come from `app/data/results.json`. Model under test: `gpt-4o-mini` via Prune, temperature 0. The answer key does not change with language, so scoring needs no Odia grader. p-values are exact McNemar tests on paired items.

### Health (the product)

300 ASHA-level MedMCQA questions, translated to Odia with Adaption.

| ID | What it measures | Result |
|---|---|---|
| **E1** | Same 300 questions, English vs Odia | **English 60.0% · Odia 52.3%** (n=300, p=0.019). 56 right only in English, 33 right only in Odia |
| **E4** | Translation fidelity: Odia back-translated to English, `gpt-4.1` judges whether the meaning is unchanged | **97.7%** faithful (293/300). On faithful items only: English 59.7%, Odia 52.2% |
| By topic | E1 split by topic (n = 21–28 per topic, so treat these as indicative only) | Danger signs **86% → 64%** (n=28) · Pregnancy care **50% → 32%** (n=28) · First aid **81% → 62%** (n=21) · Newborn care **86% → 71%** (n=28) |
| **E2** | Odia + top-3 retrieved Adaption Odia ASHA notes as context | **50.7%**, no gain over 52.3% (p=0.55; 20 fixed, 25 broken). Reported as measured; see Limitations |
| **E3** | Odia + Term Lens hints (health lexicon) | 52.0% with Term Lens hints vs 52.3% plain (fixed 11, broke 12; p = 1.0, no gain on health) |

### Science (method validation)

Before the pivot we built and validated the same pipeline on 297 SciQ science MCQs (300 translated, 0 answer keys changed, 3 dropped for duplicate options).

| ID | Result |
|---|---|
| E1 | English **96.6%** vs Odia **76.4%** (n=297) |
| E4 | Fidelity **96.0%** (285/297, `gpt-4.1` judge) |
| E2 | Odia + Adaption notes **80.1%** (p=0.12) |
| E3 | Odia + Term Lens (787-term lexicon) + notes **81.1%** (p=0.06) |
| Cost | Prune-reported spend for both science E1 runs: 594 calls, **$0.0138** |

**How to read this.** The gap is real in both domains (health E1, p=0.019), and it is not explained by bad translation (fidelity 97.7%). It is largest on exactly the topics an ASHA cannot get wrong: danger signs and pregnancy care. Grounding helped on science but not on health. That is why the product does not trust the AI on danger signs and uses fixed rules there instead.

## How it works

```
MedMCQA (ASHA-level filter, 300 Qs, EN)          SciQ (297 Qs, method validation)
        │  pipeline/health_filter_medmcqa.py, build_health_source.py
        ▼
Adaption translate (languages=["or"], estimate first) ──► QC: pair EN↔OR, check answer keys
        ▼
Eval through Prune: E1 EN vs OR · E2 + notes · E3 + Term Lens · E4 back-translation fidelity
        ▼
Adaption invent: 1,500 Odia ASHA notes + Odia health glossary ──► 489-term lexicon (Term Lens)
        ▼
App (Next.js 16 on Vercel): /visit rules (no AI) · /practice · /ask (danger check → fixed steps, else Prune) · /proof
```

- **App:** Next.js 16 (App Router, API routes), React 19, Tailwind CSS 4, Recharts, zod, on Vercel. Tests with **vitest** (92 tests: 60 visit-rule boundary tests, 23 danger-sign tests, 9 adaptive-quiz tests).
- **Pipeline:** Python 3, Adaption Python SDK, OpenAI SDK pointed at Prune.
- **Adaption:** translate (EN→Odia question sets) and invent (Odia ASHA notes, Odia glossaries).
- **Prune:** the only LLM gateway, for the app and every eval. The server holds only `PRUNE_API_KEY`; the provider key stays in Prune's vault. Each response's `prune_metadata` (cost, cache hit, signed receipt) is shown in the UI and saved with eval results.

## Safety design: on danger signs the AI is switched off

1. **`/visit` uses no AI at all.** Danger signs are fixed thresholds from NHM ASHA Modules 6–7, HBNC and IMNCI, covered by 60 boundary tests (for example a newborn below 35.5 °C is flagged). It outputs refer / review / OK, never a diagnosis or a dose.
2. **`/ask` checks for danger signs before the model.** The check is a deterministic Odia + English keyword match (`app/lib/danger.ts`). If it fires, the API returns fixed referral steps and **makes no LLM call**.
3. **The fixed steps were back-translation checked**, so the Odia says what the English says.
4. **Even when the AI is used**, the prompt restricts any danger-sign advice to the same referral steps: no medicines, no home remedies, no "wait and watch".
5. **No personal data.** No accounts, no logins. Practice progress stays in localStorage. The ANM message contains no name and is shared only by the ASHA herself.
6. **Hardened web app:** strict CSP and security headers, zod `.strict()` input validation with size limits, per-IP rate limiting, server-only secrets, generic error messages. ArgosX free deep scan: **VibeScore 96** (Security 100, Performance 100). ArgosX Pro scan: 98 (Pro AI scan, Security 100, Performance 100; the single contrast finding is fixed; re-scan of the ASHA version in progress).

## Data and licences

- **Code:** MIT (see `LICENSE`). Datasets keep their own licences, listed here.
- **MedMCQA** (health questions): MIT / Apache-2.0. The Odia translations are derived from it.
- **SciQ** (AllenAI, science validation set): CC BY-NC 3.0. Its Odia derivatives carry the same non-commercial terms.
- **NHM guidance** (ASHA Modules 6–7, HBNC, IMNCI): government publications without an open licence. We paraphrase the thresholds and steps with citations and do not redistribute the documents.
- **Odia content is machine-generated** (Adaption translate and invent) and has not yet been reviewed by native Odia health experts. Treat it as a draft until it is.

## Run it

### App (Node 20+)

```bash
cd app
npm i
cp .env.example .env.local   # PRUNE_API_KEY, PRUNE_BASE_URL, LLM_MODEL
npm run dev                  # http://localhost:3000
npm test                     # vitest
```

Without `PRUNE_API_KEY` the API returns a clearly labelled mock answer and makes no gateway call. `/visit` works fully without any key.

### Pipeline (Python 3)

```bash
cd pipeline
python3 -m venv .venv && source .venv/bin/activate
pip install adaption openai python-dotenv
# repo-root .env: ADAPTION_API_KEY, PRUNE_API_KEY, PRUNE_BASE_URL, LLM_MODEL
# DATA_DIR selects the data folder (default "data"; health runs use data/health).
# DOMAIN=health switches eval prompts and the fidelity judge to health.
```

| Script | What it does |
|---|---|
| `health_filter_medmcqa.py`, `build_health_source.py` | Filter MedMCQA to ASHA-level, single-answer questions → health source set |
| `build_source.py` | SciQ → science source set |
| `adaption_jobs.py` | Adaption upload / translate / invent / fetch / status (estimate first) |
| `build_eval_set.py` | Pair EN↔OR, QC answer keys and duplicate options |
| `eval_mcq.py` | E1 / E2 / E3 accuracy through Prune (`--lang en|or`, `--context`, `--retry-errors`) |
| `eval_fidelity.py` | E4 back-translation fidelity judge (`JUDGE_MODEL=gpt-4.1`) |
| `invent_health.py`, `invent_glossary.py` | Adaption invent: Odia ASHA notes and glossaries |
| `build_lexicon.py` | Glossary rows → Term Lens lexicon JSON |
| `build_context.py`, `build_app_data.py` | Build retrieval context and app data files |
| `e2_after_invent.sh` | Fetch invent output, build context, run E2 |

Example health run: `DATA_DIR=data/health DOMAIN=health python eval_mcq.py --lang or`.

## Limitations

- **One model.** All E1–E3 numbers are `gpt-4o-mini`. Other models may show a larger or smaller gap.
- **Small per-topic samples.** 21–28 questions per topic; the topic numbers are indicative, not conclusive.
- **MedMCQA is not the ASHA syllabus.** It is an Indian medical-entrance question bank filtered to community-health level. A question set written from the ASHA modules would be better.
- **Grounding did not help on health (E2 50.7% vs 52.3%, p=0.55).** The 1,500 Odia notes are machine-generated and need native review. In one note, the Odia gloss for convulsions used the word for diarrhoea. Notes like that can mislead the model as easily as help it.
- **Fidelity is judged by an LLM** (`gpt-4.1`), not by Odia-speaking health workers.
- **The danger-sign check is keyword-based.** It can miss a danger sign phrased in an unexpected way. That is why `/visit` (structured, no free text) is the primary tool and `/ask` is a learning aid.
- **No field testing yet.** We have not tested Shikhya with ASHAs and claim no users or outcomes.
- **The rate limiter is in-memory**, so each serverless instance keeps its own window.

## Roadmap

1. Native Odia review of the notes, lexicon and checklist strings with health trainers; re-run E2/E3 on the reviewed data.
2. A question set written from the ASHA modules, with larger samples per topic.
3. Pilot with a small group of ASHAs and their ANM, with consent and supervision.
4. Voice input and read-aloud once an Odia speech provider is available.
5. Other languages through the same pipeline (Adaption translate is language-agnostic).

## Team

Team NorthStar: Saurabh Dhabu, Harshi Yadav.

## Sponsor tracks

- **Adaption:** translated both question sets to Odia, and invented the 1,500 Odia ASHA notes and the Odia glossaries behind both Term Lens lexicons (489 health terms, 787 science terms). Every job priced with `estimate=True` first.
- **Prune:** every LLM call (app and evals) goes through Prune. The signed receipt and cost are shown under each AI answer, and eval receipts are saved with the results.
- **ArgosX:** free deep scan VibeScore 96 (Security 100, Performance 100). Pro scan: 98 (Pro AI scan, Security 100, Performance 100; the single contrast finding is fixed; re-scan of the ASHA version in progress).
