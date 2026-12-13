# Devfolio submission: Shikhya

Paste each block into the matching Devfolio field. `{{…}}` marks a value still to fill in.

---

## Project name

Shikhya (ଶିକ୍ଷା)

## Tagline (<= 80 chars)

Same AI, same science MCQs: 96.6% in English, 76.4% in Odia. Closing the gap.

## The problem it solves

Odia-medium students increasingly ask AI for help with science, but nobody checks whether the AI is as good in Odia as in English. So we checked. We gave the same 297 public science MCQs (SciQ, by AllenAI) to the same model, `gpt-4o-mini`, once in English and once in Odia, and scored both against the same answer key. **English: 96.6%. Odia: 76.4%.** That's a 20-point gap, and it comes only from the language of the question. A student who learns in their mother tongue gets a worse tutor without knowing it.

Shikhya does three things:

1. **Measures the gap reproducibly.** Adaption translates the questions into Odia. We then check that no answer key changed (none did) and drop 3 questions whose Odia options collapsed into duplicates, which leaves 297. Every eval call goes through Prune and carries a signed receipt.
2. **Builds Odia data to close it.** Adaption Invent generated a 2,000-row Odia science explanation dataset (doubt or MCQ in Odia, step-by-step answer in simple Odia with the English term in brackets). A 1,500-row Odia science glossary aimed at the specific failure we found, misread technical terms, is in progress.
3. **Puts it in front of students.** At shikhya.vercel.app a student can ask a science doubt in Odia and get an answer grounded in that data, compare it side by side with the plain model, and practise the 297 Odia MCQs with an English toggle. Every answer shows its real cost in rupees and a signed Prune receipt. Ask the same doubt again and it's a cache hit at ₹0.

Results so far: first grounded run (naive retrieval) 76.8%, i.e. no real gain, and we report that. After fixing retrieval: {{E2_ACC}}. Translation fidelity (judged by `gpt-4.1`): {{E4_FIDELITY}}. On faithfully translated questions only, the gap is {{E4_FAITHFUL_GAP}}.

## Challenges we ran into

- **The voice provider had no Odia.** We planned spoken Odia doubts and spoken answers. Gnani's STT/TTS didn't support Odia, and a Hindi stand-in would have defeated the point. We removed the voice code entirely instead of shipping something that didn't work.
- **A tokenizer bug made Odia retrieval nearly useless.** Our first grounded eval split text with Python's `\w`, which doesn't match Odia vowel signs (matras), so every Odia word broke into fragments and the retriever matched noise. We fixed it by tokenizing on the Odia Unicode block and adding IDF weighting.
- **The first grounded eval showed no gain, and we said so.** Odia accuracy with Adaption context went from 76.4% to 76.8%, which is within noise. We kept that number on the proof page and in the README instead of hiding it, then found and fixed the retrieval bug above and re-ran ({{E2_ACC}}).
- **A weak LLM judge called correct Odia science wrong.** For translation fidelity we back-translated each Odia question and asked an LLM whether the meaning was preserved. `gpt-4o-mini` repeatedly flagged ଅମ୍ଳଜାନ, the standard Odia textbook term for oxygen, as meaning "acid", and marked correct translations as unfaithful. That would have blamed the translation for the model's own weakness in Odia, which is exactly the effect we're trying to measure. We re-judged everything with `gpt-4.1`.
- **Provider credits ran out mid-eval.** Some calls failed partway through a run. We added a `--retry-errors` mode that re-runs only the failed items. Every published result file reports `errors: 0`.
- **Translation QC.** In 3 of the 300 questions, two Odia options came out identical (for example, "mouse" and "rat" both became ମୂଷା). We drop them instead of scoring ambiguous questions, and log every drop in `translation_qc.json`.

## Tech stack

- **App:** Next.js 16 (App Router, API routes), React 19, Tailwind CSS 4, Recharts, zod, deployed on Vercel
- **LLM:** OpenAI SDK → Prune gateway (`https://api.withprune.com/v1`), `gpt-4o-mini` for answers and evals, `gpt-4.1` as the fidelity judge
- **Data pipeline:** Python 3, Adaption Python SDK (`adaption`), OpenAI SDK, python-dotenv
- **Data:** SciQ (AllenAI, CC BY-NC 3.0), plus Adaption-translated and Adaption-invented Odia datasets
- **Security:** strict CSP and security headers, zod strict validation, per-IP rate limiting, server-only secrets

## Sponsor tracks

### Best Use of Adaption

Adaption is the core of the project. We used **Translate** to turn 300 English science MCQs into Odia (`datasets.translate(languages=["or"])`, priced with `estimate=True` first). Translation is the measuring instrument, so we checked it: 0 answer keys changed and 3 duplicate-option rows were dropped, leaving 297 usable pairs. Fidelity was judged by back-translation ({{E4_FIDELITY}}). We used **Invent** to create the data that closes the gap: a 2,000-row Odia science explanation dataset (`datasets.invent(dataset_prompt=…)`, estimate first), with a 1,500-row Odia science glossary aimed at the misread-term failure in progress. We measure whether that data helps: the first grounded run showed no gain (76.8% vs 76.4%), and after fixing retrieval it scored {{E2_ACC}}. Because the pipeline is language-agnostic, Marathi or any other of Adaption's 242 languages only needs a different `languages=[…]` value.

### Best Use of Prune

Every LLM call in Shikhya goes through Prune: the app's answers and explanations, both E1 evals (594 calls, ≈ $0.014), E2, the fidelity judge, and subject tagging. Our server holds only a Prune key; the provider key stays in Prune's vault. Instead of discarding `prune_metadata`, we use it in the product. Under every answer a chip shows the cost in rupees, the provider, and an expandable **signed receipt** (`receipt_signature`, `receipt_signed_at`, `receipt_signing_key_id`, request and response SHA-256). Ask the same doubt twice and Prune's exact cache returns it at **₹0**, which matters when 40 students in a class ask the same question. The receipts for every eval call are saved alongside the results, so anyone can audit the numbers.

### ArgosX: Most Secure Build

Shikhya has no logins and collects no personal data; all question data is public. Every route sends a strict CSP with no third-party origins, plus HSTS, `X-Frame-Options: DENY`, nosniff, `Referrer-Policy`, a locked-down `Permissions-Policy` and COOP/CORP same-origin headers, and production source maps are off. Every API body is validated with zod `.strict()` (unknown keys rejected, length and pattern limits, 8 KB cap, JSON-only). Each route is rate-limited per IP and returns `429` with `Retry-After`. The Prune key lives only in `server-only` modules, and errors return generic messages. ArgosX scan: {{ARGOSX_RESULT}}.

## Links

- Live app: https://shikhya.vercel.app
- Proof page: https://shikhya.vercel.app/proof
- GitHub: {{GITHUB_URL}}
- Demo video: {{DEMO_VIDEO_URL}}
- Prune signed-receipt screenshot: {{PRUNE_RECEIPT_SCREENSHOT}}
- ArgosX scan / badge: {{ARGOSX_LINK}}
