# Shikhya: 2:30 demo script

Screen recording of the live site, https://shikhya.vercel.app, in a phone-width browser window (about 420 px) or on a real phone. English voice-over. Every number spoken below is from `data/results/*.json`. Don't say a number that isn't on screen or in this script.

**Before recording:**
- Fill `{{E2_ACC}}` and `{{E4_FIDELITY}}` in this script, and pick the 1:45 line that matches E2 (gain or no gain).
- Do one warm-up run of the photosynthesis compare. Check that the base answer drifts to optics and the grounded answer says photosynthesis. If the base answer doesn't drift on the day, use the alternate line at 0:35.
- Then ask a *different* doubt once, so the photosynthesis question is still a cache miss when you first ask it on camera. If it's already cached, the 1:05 beat won't work.

| Time | On screen (exact actions) | Voice-over |
|---|---|---|
| **0:00–0:15** | Landing page `/`. Hold on the headline numbers (English 96.6% vs Odia 76.4%). | "We gave the same AI the same 297 science questions twice, once in English and once in Odia. In English it got 96.6% right. In Odia, 76.4%. Same model, same questions, same answer key. The only thing that changed was the language." |
| **0:15–0:20** | Tap **Ask a doubt** in the nav → `/ask`. | "So an Odia-medium student gets a worse tutor, and doesn't know it. This is Shikhya." |
| **0:20–0:35** | Tap the first sample chip **ପ୍ରକାଶ ସଂଶ୍ଳେଷଣ କ'ଣ?** Tap **Compare base vs grounded**. Wait for both answers to load. | "A student asks in Odia: what is photosynthesis? We run it twice, through the plain model and through Shikhya's grounded model." |
| **0:35–0:55** | Scroll so both answers are visible. Point the cursor at the base answer's opening line (optics / light), then at the grounded answer's opening line (photosynthesis). | "The plain model reads ପ୍ରକାଶ, which means light, and answers about **optics**. Wrong topic. The grounded answer uses Odia science notes we generated with Adaption, and correctly explains **photosynthesis**, with the English term in brackets." *(Alternate if the base answer doesn't drift: "This is the failure we kept seeing in the eval: Odia science terms that look like everyday words get misread. The grounded answer anchors the term.")* |
| **0:55–1:05** | Point at the **Prune** chip under the grounded answer: the ₹ cost. | "Every AI call goes through Prune. Here's the real cost of this answer, in rupees." *(Read the amount shown on screen. Don't round it or guess it.)* |
| **1:05–1:20** | Ask the same Odia question again (tap the sample chip, then ask in grounded mode). The chip now shows **cache hit ⚡ ₹0**. | "Ask the same doubt again, as forty students in one class would. Prune serves it from cache: zero rupees." |
| **1:20–1:35** | Tap **Signed receipt ✓** on the chip to expand it. Hold on the signature, signed-at time and key ID. | "And every answer carries a signed receipt: signature, timestamp, signing key, and hashes of the request and response. So the cost isn't something we claim. You can check it." |
| **1:35–2:00** | Tap **Proof** → `/proof`. Scroll slowly: E1 bars (96.6 / 76.4) → translation QC (300 translated, 0 answer keys changed, 3 dropped, 297 usable) → E2 → E4. | "Every number here is read straight from our eval files. Adaption translated 300 questions into Odia. Zero answer keys changed. Three had duplicate options, so we dropped them, leaving 297. Our first grounded run gave no gain, 76.8%, and it's still on this page. We found a tokenizer bug that was breaking Odia words apart, fixed it, and re-ran: **{{E2_ACC}}**. Translation fidelity, judged by GPT-4.1: **{{E4_FIDELITY}}**." |
| **2:00–2:15** | Tap **Practice** → `/practice`. Answer one Odia question. Flip the **English** toggle on to show the original side by side, then open the Odia explanation. | "Students can practise all 297 questions in Odia, check the English original with one tap, and get the explanation in Odia." |
| **2:15–2:30** | Back to `/`. Hold on the logo and URL **shikhya.vercel.app**. | "I run a coaching academy in Islampur, Maharashtra, and I see the same gap with my Marathi-medium students. [Saurabh to confirm wording] Odia today. Adaption supports 242 languages, so Marathi is next. Shikhya: a student's mother tongue shouldn't cost them marks." |

## Notes for the recording

- **Pick the 1:45 line after E2 is in.** If E2 shows a real gain, keep the line as written. If it doesn't, replace the end with: "…fixed it, and re-ran: {{E2_ACC}}. Still not the gain we want, which is why our next dataset is an Odia science glossary aimed at exactly these misread terms." Don't call a gain of less than a point "closing the gap".
- **Never say NEET or JEE.** The question set is SciQ, a public general-science set.
- **Don't claim users, schools or student outcomes.** We haven't measured any.
- **Keep the founder line to one sentence**, and wait for Saurabh to approve the wording.
- **If the live model call fails on camera,** cut to the `/proof` page's photosynthesis example link and re-take. Don't use a mock answer: the chip would say "mock mode".
