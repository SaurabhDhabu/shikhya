# Shikhya: 2:30 demo script (presenter: Harshi)

Screen recording of https://shikhya.vercel.app in a phone-width browser window (about 420 px) or on a real phone. Simple English voice-over. **Only say numbers that are in this script or on screen.** Every number here comes from `app/data/results.json`.

**Before recording (5 minutes):**
- Open https://shikhya.vercel.app once so it is warm. Do one practice run of each step below.
- Clear the practice progress (use a fresh private window) so the mastery panel starts empty.
- Have WhatsApp Web or the phone's WhatsApp ready, so the share step opens cleanly. Do not send the message to anyone; show it and cancel.

| Time | On screen (what to click) | What to say |
|---|---|---|
| **0:00–0:15** | Home page `/`. | "ASHAs are Odisha's community health workers. They learn and work in Odia. We asked: how well does AI understand health questions in Odia? This is Shikhya, an Odia tutor for ASHAs that measures its own accuracy." |
| **0:15–0:50** | Tap **Visit** → choose **Newborn baby (0–42 days)**. Enter body temperature **35.2**. Tap **Yes** on **"Not able to feed, or sucking poorly"**. The result turns **RED: "Danger — refer now"**. Scroll to **What to do** and **Source**. | "First, the home-visit checklist. A newborn at 35.2 degrees who is not feeding. Shikhya shows red: refer now, call 108. These rules come from the NHM ASHA modules and newborn-care guidelines, and there is no AI here at all. Sixty tests check the cut-off points." |
| **0:50–1:05** | Scroll to **Message for ANM**. Tap **Share on WhatsApp**. Show the message in WhatsApp, then cancel without sending. | "With one tap she can send a short message to her ANM on WhatsApp. It has no name and no phone number, and nothing leaves the phone unless she shares it." |
| **1:05–1:25** | Tap **Ask**. Tap the sample **"A pregnant woman is bleeding. What should I do?"** (ଗର୍ଭବତୀ ମହିଳାଙ୍କର ରକ୍ତସ୍ରାବ ହେଉଛି…) and ask. Point at the red **Refer now / call 108** banner and the line **"Danger sign found, so the AI is not used."** | "Now the doubt desk. She asks: a pregnant woman is bleeding, what do I do? Bleeding is a danger sign, so Shikhya does not use the AI at all. It shows fixed NHM referral steps, checked in Odia and English: call 108, inform the ANM." |
| **1:25–1:50** | Tap the sample **"Why are IFA tablets given to pregnant women?"** and ask (grounded on). Show the Odia answer, the **Term Lens** chips, then the **Prune** chip: read the cost shown, then open the signed receipt. | "For a normal question, like why IFA tablets are given in pregnancy, the AI answers in Odia, grounded on Odia ASHA notes we generated with Adaption. Term Lens shows the English meaning of health terms. Every AI call goes through Prune. Here is the cost of this answer, and a signed receipt." *(Read the amount on screen. Do not guess it.)* |
| **1:50–2:10** | Tap **Practice**. Answer **2 questions** (one right, one wrong if possible). Scroll to **Topic mastery**. | "Practice is an Odia quiz with 293 ASHA-level questions across 11 topics. It asks from her weakest topic first, and the mastery panel shows where she stands. Her progress stays on her phone." |
| **2:10–2:30** | Tap **Proof**. Hold on the English-vs-Odia chart (60.0% vs 52.3%), then the by-topic chart (danger signs 86 → 64). | "Here is why we built it this way. On 300 health questions, the same AI scores 60 percent in English and 52.3 percent in Odia. On danger signs it drops from 86 to 64 percent, on a small sample. Adding our Odia notes did not fix that, and we show that result too. So on danger signs, Shikhya switches the AI off. Shikhya: shikhya.vercel.app." |

## If the live AI fails (30-second fallback)

If the IFA answer errors, hangs or shows "mock", do not retake more than once. Record this instead, replacing 1:25–1:50:

| Time | On screen | What to say |
|---|---|---|
| 0:00–0:10 | Stay on `/ask` and show the bleeding result again (it needs no AI, so it always works). | "The danger-sign path never depends on the AI. It works even when the AI service is down." |
| 0:10–0:20 | Tap **Visit** and show the RED newborn result again. | "The home-visit checklist is fully offline logic too: rules, not a model." |
| 0:20–0:30 | Tap **Proof** and scroll to the sponsors section. | "Normal answers go through Prune, with a signed receipt for every call. You can see the measurements behind every answer here." |

## Rules for the recording

- **No claims about users, ASHAs using it, or health outcomes.** We have not tested with ASHAs yet.
- **Do not call it a diagnosis tool.** Say "checklist", "refer", "danger sign".
- **Say "small sample"** whenever you mention the by-topic numbers.
- **Do not send the WhatsApp message to anyone.** Show it and cancel.
