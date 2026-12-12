# Shikhya (ଶିକ୍ଷା): close the AI language gap for Odia-medium students

HackOdisha 6.0 spec. Written 2026-12-12 23:56 IST.
**Target submit: 2026-12-13 11:30 IST.** Devfolio's official end is 2026-12-13 18:00 IST; the gap is buffer, not plan.

---

## 0. Discord facts (read 2026-12-13 00:40 IST, #announcements)
- **Deadline extended to 13 Dec 18:00 IST.** Team on Devfolio: NorthStar (Saurabh + HarshiYadav).
- **The only cash is the Open prizes** ($350 / $200 / $150). Every sponsor prize is credits or perks:
  - Adaption: $1,000 credits + Builder tier per member of the best-use team, plus swag. **Sign up via the referral link in #announcements** (adaptionlabs.ai/app/auth/referral) to get $1,250 in participant credits.
  - Prune: 1st = 12 months Pro, 2nd = 6, 3rd = 3. One real API request unlocks 30-day Pro for the team. Setup page: withprune.com/hackodisha.
  - ArgosX: winner gets a $249 human review, runners-up 5 Pro scans. Team code `HACKODISHA-6`. Event and leaderboard: getargosx.com/events/hackodisha-6.
  - Gnani: 5,000 credits for everyone, 10,000 for winners. It has its **own problem statements** (PDF in #announcements); not read yet.
- So **optimize for Open Winner first.** That means product quality, the story and a live demo. Sponsor tracks are cheap bonus wins on the same build.

## 1. The win thesis

Prize money is concentrated in sponsor tracks, not the open prizes. Verified from the Devfolio prizes page on 2026-12-12:

| Prize | Value | What it takes (verified) | Our play |
|---|---|---|---|
| **Adaption: Best Use of Adaption** | **$2,250** | Track only; criteria not public. Product: Adaptive Data (Improve / Invent / Translate, 242 languages) + AutoScientist (trains a LoRA on your task). Python SDK `adaption`, key `ADAPTION_API_KEY`, free plan invents up to 5,000 rows | **Core of the project.** Measurable before/after |
| **Prune: Best Use of Prune** | $925 | Hackathon page: sign up with the event link, vault a provider key, swap base URL to `https://api.withprune.com/v1`, send a real request, **screenshot the signed receipt** | Every LLM call goes through Prune. Show cost receipts, cache hits and spend caps *inside the product* |
| ArgosX: Most Secure Build | $394 | Automated scan of the **deployed URL**, live leaderboard, fix and rescan; synthetic data only | Deploy early, scan, fix, rescan; show the badge |
| Open Winner / Runner-up / 2nd | $350 / $200 / $150 | Judging criteria not published | One clear story, a working live demo, real numbers |
| Gnani.ai: Voice AI | $150 | API key at app.gnani.ai; STT `api.vachana.ai/stt/v3`; Odia support **unverified** | Spoken Odia doubts plus answers read aloud. **Cut first** |
| Fueler / Livefolio / ResumeFit / Featherless | perks | Unclear | Publish the project on Fueler (10 min). Skip the rest |

Reachable cash if it all lands: about **$4,069**. **Check Discord for whether one project may enter several partner tracks.**

**Why this project rather than ASHA-Voice:**
1. **Adaption fit.** Its headline feature is "translate and invent data across 242 languages." Our core is exactly that: translate a STEM question set into Odia, measure how much worse AI does in Odia, then close the gap. The metric is **objective**: MCQ answer keys don't change with language, so scoring needs no Odia speaker. ASHA-Voice needs hand-labelled extraction cases.
2. **Founder credibility.** Saurabh runs a coaching academy and an edtech SaaS. He sees the same gap with Marathi-medium students in Islampur, which is a true first-person story. Nobody on the team can truthfully speak for ASHA workers.
3. **No "the government already built this" objection.** ANMOL, RCH and U-WIN already cover health records. Nobody measures or fixes how much worse AI performs in regional-medium exam prep.
4. **Low safety risk.** It gives no medical advice and uses no patient data. ArgosX's rules forbid real personal data.
5. **Generalizes.** "Odia first, then any of the 242 languages" is a scale story judges like.

## 2. The problem (pitch version; verify every bracketed claim before saying it)

- Lakhs of Odisha students study in Odia medium [verify: BSE Odisha / CHSE medium-wise numbers]. NEET-UG and JEE Main can be written in Odia [**verify on neet.nta.nic.in / jeemain.nta.nic.in info bulletins; unverified**].
- Students now learn with AI, but **AI explains science worse in Odia than in English.** We don't assert this; **we measure it** (E1 below). The measured number is the hook.
- Practice material and doubt-solving in Odia are scarce, so the student either struggles in English or goes without help.

Hook line (fill X and Y with real E1 numbers): *"The same AI that scores X% on NEET questions in English scores Y% in Odia. A student's mother tongue shouldn't cost them marks. Shikhya closes that gap."*

## 3. What we build (scope for 12 hours)

### 3.1 Data and model pipeline (Python, `pipeline/`), started FIRST because the jobs are async
1. **Source set:** about 200 text-only NEET PYQ MCQs (Physics, Chemistry, Biology) with answer keys. No images. Past NEET papers are public. Export read-only from the AiCharya bank (`source=PYQ`) or a public PYQ dump. Store as `data/source_en.jsonl`.
2. **Adaption Translate → Odia:** `data/odia_v1.jsonl`, answer key carried over unchanged.
3. **Translation fidelity check:** back-translate Odia to English and have an LLM judge semantic equivalence. Report the % faithful. This is our honest quality number without an Odia reviewer.
4. **Adaption Invent:** about 1,000–3,000 rows of an Odia worked-explanation and glossary dataset (stay inside the free plan's 5,000 rows), for example "explain this concept to a Class 11 Odia-medium student, step by step, with the standard Odia science term plus the English term in brackets."
5. **Adaption Improve** on the invented set (dedupe and quality pass). Log Adaption's reported quality delta.
6. **AutoScientist (Tier B, only if `estimate=True` says it finishes in under 4h):** train a LoRA on a small open model for "answer and explain an Odia MCQ." Download the tar and serve it with vLLM on a GCP L4 (we hold GCP credits). If the estimate is longer, **skip it and say so in the submission**. Tier A still stands.

### 3.2 Eval (`pipeline/eval/`): the numbers that win Adaption
| ID | Measures | Setup |
|---|---|---|
| **E1 Odia gap** | Accuracy EN vs OR, same 200 MCQs | Small model (e.g. gpt-4o-mini / gemini-flash via Prune), temp 0 |
| **E2 Fix A** | Accuracy OR **with** Adaption-invented Odia glossary/worked examples as retrieved context | Same model |
| **E3 Fix B** (stretch) | Accuracy OR, AutoScientist LoRA vs its base model | vLLM on GCP |
| **E4 Fidelity** | % back-translations judged faithful | Step 3 above |
| **E5 Explanation quality** | LLM-judge 1–5 on 30 Odia explanations, base vs with Adaption data | Rubric in repo |

Results go to `eval/results/*.json` and the Proof page. **Every number in the pitch comes from these files. If a fix doesn't help, we say so.**

### 3.3 App (Next.js + Tailwind on Vercel, API routes on the server; keys never reach the client)
1. **Practice (`/practice`)**: pick a subject, get an Odia MCQ with an "English" toggle shown side by side, answer, see an Odia explanation (Adaption-grounded). Mobile-first, big touch targets.
2. **Ask a doubt (`/ask`)**: type or **speak** in Odia (Gnani STT; Hindi fallback if Odia isn't supported). The answer comes in simple Odia and can be **read aloud** (Gnani TTS if Odia is supported). Under each answer, a **Prune chip**: "cost ₹0.0x · cached · receipt ✓" linking to the signed receipt. Asking the same doubt twice shows a cache hit at ₹0.
3. **Proof (`/proof`), the judges' page**: E1–E5 charts, the Prune savings total, the per-student spend cap, the ArgosX badge, and an architecture diagram showing which sponsor does what.
4. A footer on every page reads: *"Explanations are AI-generated; check with your teacher."*

### 3.4 Prune (deep use, not a logo)
- **All** LLM traffic goes through `https://api.withprune.com/v1` (OpenAI SDK, `PRUNE_API_KEY`). Provider keys stay in the Prune vault.
- Show `prune_metadata` (cost, optimizations, `receipt_signature`) in the UI, with a link to `/verify`.
- **Shield spend cap** as a product feature: "a school sets ₹X per student per month and AI cost can never overrun." That's the right business story for price-sensitive Indian schools.
- The caching story: 40 students ask the same doubt and pay once. Show the cache-hit ratio on `/proof`.
- Screenshot the signed receipt for judging. The Prune hackathon page asks for exactly this.

### 3.5 Security (ArgosX)
Use server-only keys, rate limiting on API routes, zod input validation, a CSP plus security headers, no PII collected, and synthetic data only. Deploy by **07:00**, scan at getargosx.com/test, fix the findings, rescan, and screenshot before and after.

## 4. Out of scope
Logins/accounts, a teacher dashboard, payments, images or diagrams in questions, other languages (mention as the roadmap only), and any reuse of AiCharya application code. The hackathon repo is fresh code; only public PYQ data is reused.

## 5. Timeline (IST, 13 Dec)
| Time | Saurabh | Claude (agents) |
|---|---|---|
| 00:00–00:45 | Accounts and keys (see §7); paste Discord bounty text | Scaffold repo; export source set; Adaption SDK smoke test |
| 00:45–01:30 | Sleep is allowed after keys are in | **Kick off Adaption Translate + Invent** (async); E1 English baseline |
| 01:30–05:00 | Sleep | Eval harness, `/practice`, `/ask`, Prune wiring + receipts, Gnani Odia probe |
| 05:00–07:00 | Sleep | Adaption data lands → E1 Odia, E2, E4, E5; AutoScientist estimate → go/no-go |
| 07:00–08:30 | Wake: check Odia output, test voice on phone | Deploy to Vercel; ArgosX scan → fix → rescan; `/proof` page |
| 08:30–10:00 | Record demo video (script provided) | README, architecture diagram, Devfolio text, Fueler entry |
| 10:00–11:30 | **Submit on Devfolio** (you click submit) | Final checks on the live URL |
| 11:30–18:00 | Buffer; E3 if AutoScientist is still running | |

Cut order if late: Gnani TTS → Gnani STT → E3/AutoScientist → E5. **Never cut:** E1, E2, Prune receipts, the live deploy.

## 6. Demo video (2:30)
0:00 hook with the measured E1 gap · 0:20 Practice in Odia, toggle to English · 0:50 speak a doubt in Odia → Odia answer read aloud · 1:15 ask again → Prune cache hit at ₹0, open the receipt · 1:35 `/proof`: gap → fix numbers, Adaption pipeline · 2:05 ArgosX badge, architecture · 2:20 "Odia today; 242 languages tomorrow, starting with Marathi in my own academy."

## 7. Access needed from Saurabh (now, before sleeping)
1. **Discord**: log in in Chrome (`discord.gg/92QZwpgdC`). I'll read the Adaption, Prune, ArgosX and Gnani bounty channels, coupon codes, submission rules and the multi-track rule.
2. **Adaption**: sign up at adaptionlabs.ai/app/auth, create an API key, put it in `~/hackodisha-6/.env` as `ADAPTION_API_KEY=`. Ask on Discord for hackathon credits.
3. **Prune**: sign up via the event link (from Discord), redeem the organizer coupon, vault an OpenAI or Gemini key, create a Prune key → `PRUNE_API_KEY=`.
4. **Gnani**: get a key at app.gnani.ai/voice → `GNANI_API_KEY=` (+ key id if the console gives one).
5. **Vercel**: already logged in on this Mac. Confirm I can create a new project `shikhya`.
6. **GitHub**: OK to create a public repo `shikhya` under your account at submission time.
7. **Devfolio**: you do the final submit. I prepare every field.
8. Optional but powerful: **one real Odia speaker** (a friend or student) to read five Odia questions and voice-record one doubt, and one sentence from you about a Marathi-medium student at DIA (true, in your own words).
