# Devfolio submission: Shikhya

Paste each block into the matching Devfolio field. `{{…}}` marks a value still to fill in.

---

## Project name

Shikhya (ଶିକ୍ଷା)

## Tagline

An Odia AI tutor for ASHA health workers that measures its own accuracy, and switches the AI off on danger signs.

## The problem it solves

ASHAs, Odisha's community health workers, learn and work in Odia. AI health help is mostly built and tested in English, and nobody checks how well it understands health questions in Odia. A published benchmark (MILU, arXiv 2411.02538) shows GPT-4o-mini at 70.5% in English and 47.3% in Odia on general knowledge. That is not medical and not our measurement, and we found no Odia medical benchmark at all.

So we measured it. We took 300 ASHA-level health questions from MedMCQA, translated them into Odia with Adaption, and gave the same model (`gpt-4o-mini`) both versions. **English 60.0%, Odia 52.3%** (n=300, p=0.019). The translation is not the cause: back-translation fidelity is 97.7%. The drop is largest on the topics an ASHA can least afford to get wrong. Danger signs fall from 86% to 64%, and pregnancy care from 50% to 32%. These per-topic samples are small (21–28 questions each), so treat them as indicative.

An ASHA asking an AI in Odia gets a weaker answer and has no way of knowing it.

## What it does (solution)

Shikhya, live at https://shikhya.vercel.app, has four parts:

- **Visit (`/visit`): a home-visit checklist with no AI.** It covers pregnancy, newborns (0–42 days) and sick children (2 months–5 years). Deterministic thresholds from NHM ASHA Modules 6–7, HBNC and IMNCI give **RED** (refer now, call 108), **AMBER** (ANM to review within 24 hours) or **GREEN**. It is covered by 60 boundary tests. "Message for ANM" builds a WhatsApp summary with no personal data. Nothing leaves the phone unless the ASHA shares it.
- **Practice (`/practice`): an adaptive Odia quiz.** It has 293 ASHA-level questions across 11 topics, asks from the weakest topic first, and shows a topic-mastery panel. Progress stays in the browser. "Explain in Odia" explains each answer.
- **Ask (`/ask`): an Odia doubt desk.** Answers are grounded on 1,500 Odia ASHA notes generated with Adaption. Term Lens shows the English meaning of Odia health terms from a 489-term lexicon. **A deterministic danger-sign check runs first. If it finds one, the AI is not used.** The page shows "Refer now / call 108" and fixed, back-translation-checked NHM referral steps instead.
- **Proof (`/proof`): every measurement**, read from the same results file as this submission, including the ones that did not go our way.

Every AI answer goes through Prune and shows its cost and a signed receipt.

## How we built it

- **Pipeline (Python):** we filtered MedMCQA to ASHA-level, single-answer questions. **Adaption translate** produced the Odia version, and we checked answer keys and duplicate options. Evals ran through **Prune**: E1 (English vs Odia), E2 (with notes), E3 (with Term Lens hints) and E4 (back-translation fidelity judged by `gpt-4.1`). Significance is an exact McNemar test on paired items. **Adaption invent** generated the 1,500 Odia ASHA notes and the Odia health glossary behind the 489-term lexicon.
- **App:** Next.js 16 on Vercel, React 19, Tailwind CSS 4, zod and Recharts. 92 vitest tests: 60 visit-rule boundary tests, 23 danger-sign tests and 9 adaptive-quiz tests.
- **Method first:** we built and validated the whole pipeline on 297 SciQ science MCQs before the pivot. English scored 96.6% and Odia 76.4%, with fidelity at 96.0%. Adaption notes raised Odia to 80.1% (p=0.12), and Term Lens plus notes to 81.1% (p=0.06).

## Challenges we ran into

- **We pivoted mid-hackathon from school science to ASHA health.** The science pipeline worked, but ASHAs are a group where a wrong Odia answer has real consequences and nobody had measured anything. Because the pipeline was data-driven (`DATA_DIR`, `DOMAIN`), the same scripts re-ran on health data.
- **A negative result: grounding did not help on health.** With 1,500 Adaption Odia notes as context, Odia accuracy was 50.7% against 52.3% without (p=0.55; 20 fixed, 25 broken). We report it on `/proof` as measured. When we read the notes, we found why: they are machine-generated and need native review. One note glossed convulsions with the Odia word for diarrhoea, and a note like that misleads the model.
- **That result shaped the design.** If grounding cannot be trusted on health, the AI cannot be trusted on danger signs. So `/visit` uses no AI, and `/ask` switches the AI off whenever a danger sign appears. We tuned the keyword check for everyday phrasings like "not drinking milk" and "body cold".
- **LLM judges misread standard Odia.** On the science set, a weaker judge marked ଅମ୍ଳଜାନ (the textbook Odia word for oxygen) as "acid". We re-judged everything with `gpt-4.1`.
- **An Odia tokenizer bug.** Python's `\w` does not match Odia vowel signs, so retrieval split words into fragments. We fixed it with the Odia Unicode block plus IDF weighting.
- **No Odia voice.** The speech provider we tried did not support Odia, so we cut voice instead of shipping a Hindi stand-in.

## What we learned

- Measure before building. The Odia gap is real on health questions (p=0.019) and largest on danger signs and pregnancy care.
- A method that works in one domain (notes helped on science) can fail in another (no gain on health). Only measuring tells you which.
- In health, the safest AI feature is sometimes no AI. Fixed rules and fixed referral steps are what an ASHA should get on a danger sign.
- Machine-generated regional-language content needs native review before anyone relies on it.

## What's next

1. Native Odia review of the notes, lexicon and checklist strings with health trainers, then re-run E2 and E3.
2. A question set written from the ASHA modules, with more questions per topic.
3. A small supervised pilot with ASHAs and their ANM.
4. Odia voice input and read-aloud when a provider supports it.
5. More languages through the same pipeline.

## Tech stack

Next.js 16, React 19, Tailwind CSS 4, zod, Recharts, vitest, Vercel · Python 3, Adaption SDK, OpenAI SDK → Prune gateway · `gpt-4o-mini` (answers and evals), `gpt-4.1` (fidelity judge) · MedMCQA (MIT/Apache-2.0), SciQ (CC BY-NC 3.0)

## Sponsor tracks

### Best Use of Adaption

Adaption built every piece of Odia data in Shikhya.
- **Translate** (`languages=["or"]`, estimate first) turned 300 ASHA-level health questions and 300 science questions into Odia. We checked answer keys and duplicate options, and fidelity is 97.7% on health and 96.0% on science (`gpt-4.1` judge).
- **Invent** generated the 1,500 Odia ASHA notes behind `/ask`, plus the Odia glossaries behind Term Lens: 489 health terms and 787 science terms.

We measured what each piece adds. On science, notes plus Term Lens raised Odia accuracy from 76.4% to 81.1% (p=0.06). On health, the notes gave no gain (50.7% vs 52.3%, p=0.55). We report that and point to native review as the fix. The health Term Lens result: 52.0% with Term Lens hints vs 52.3% plain (fixed 11, broke 12; p = 1.0, no gain on health).

### Best Use of Prune

Prune is the only LLM gateway in Shikhya. It carries every app answer, every "Explain in Odia" and every eval call, including the `gpt-4.1` fidelity judge. Our server holds only a Prune key; the provider key stays in Prune's vault. We use `prune_metadata` in the product: under each AI answer a chip shows the cost and an expandable signed receipt (signature, timestamp, signing key, request and response hashes). Eval receipts are saved with the results so the numbers can be audited. The two science E1 runs took 594 calls and cost $0.0138, as reported by Prune.

### ArgosX: Most Secure Build

Shikhya has no accounts and collects no personal data. Practice progress stays in localStorage, and the ANM message contains no name. Every route sends a strict CSP, HSTS, `X-Frame-Options: DENY`, nosniff, `Referrer-Policy`, a locked-down `Permissions-Policy` and COOP/CORP same-origin. Every API body is validated with zod `.strict()` (8 KB cap, JSON only). Each route is rate-limited per IP and returns `429` with `Retry-After`. Secrets stay in server-only modules, and errors are generic. On danger signs the AI is not called at all. ArgosX free deep scan: **VibeScore 96 (Security 100, Performance 100)**. Pro scan: 98 (Pro AI scan, Security 100, Performance 100; the single contrast finding is fixed; re-scan of the ASHA version in progress).

## Team

Team NorthStar: Saurabh Dhabu, Harshi Yadav.

## Links

- Live app: https://shikhya.vercel.app
- Proof page: https://shikhya.vercel.app/proof
- GitHub: https://github.com/SaurabhDhabu/shikhya
- Demo video: {{DEMO_VIDEO_URL}}
- ArgosX Pro scan: 98 (Pro AI scan, Security 100, Performance 100; the single contrast finding is fixed; re-scan of the ASHA version in progress)
