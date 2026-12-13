import Link from "next/link";
import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import Footer from "@/components/Footer";
import { Badge, Button, Card, SectionHeading } from "@/components/ui";
import { healthGap, loadResults, toPct } from "@/lib/results";
import { HEALTH_QUESTIONS, HEALTH_TOPICS } from "@/lib/health";
import { EN } from "@/lib/visit/strings.en";

/* ---------- Inline icons (24px, stroke = currentColor) ---------- */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}
const ICONS = {
  voice: (
    <Icon>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </Icon>
  ),
  offline: (
    <Icon>
      <path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" />
      <circle cx="12" cy="19.5" r="1" fill="currentColor" />
    </Icon>
  ),
  shield: (
    <Icon>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z" />
      <path d="M12 8v4.5M12 15.8v.2" />
    </Icon>
  ),
  vaccine: (
    <Icon>
      <path d="m17 3 4 4M19 5l-9.5 9.5M14 4l6 6M7.5 12.5l4 4M5 19l2.5-2.5M8.5 11.5l4 4L9 19H5v-4l3.5-3.5Z" />
    </Icon>
  ),
  mother: (
    <Icon>
      <circle cx="12" cy="5" r="2.2" />
      <path d="M8 21v-5.5a4 4 0 0 1 8 0V21M9.5 13.5c1.5 1.4 3.5 1.4 5 0" />
    </Icon>
  ),
  cards: (
    <Icon>
      <rect x="3" y="6" width="13" height="15" rx="2" />
      <path d="M8 3h11a2 2 0 0 1 2 2v12" />
    </Icon>
  ),
  receipt: (
    <Icon>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </Icon>
  ),
  check: (
    <Icon>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="m8 12.5 2.5 2.5L16 9.5" />
    </Icon>
  ),
  alert: (
    <Icon>
      <path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9.5v4M12 17v.2" />
    </Icon>
  ),
  target: (
    <Icon>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="0.8" fill="currentColor" />
    </Icon>
  ),
};

const STEPS = [
  {
    icon: ICONS.check,
    title: "Tick what you see",
    odia: "ଯାହା ଦେଖୁଛନ୍ତି ଟିକ୍ କରନ୍ତୁ",
    body: "Pick a pregnancy, newborn, postnatal or sick-child visit and tick the signs in front of you.",
  },
  {
    icon: ICONS.alert,
    title: "Rules flag danger, call 108",
    odia: "ବିପଦ ସଙ୍କେତ ଦେଖିଲେ 108 କୁ କଲ୍ କରନ୍ତୁ",
    body: "Fixed NHM danger-sign rules turn the banner red: refer now, call 108, inform the ANM. No AI in this step.",
  },
  {
    icon: ICONS.target,
    title: "Practice your weakest topic",
    odia: "ଦୁର୍ବଳ ବିଷୟ ଅଭ୍ୟାସ କରନ୍ତୁ",
    body: `Ten minutes of Odia questions on ${HEALTH_TOPICS.length} ASHA topics. The next question comes from your weakest one.`,
  },
];

const FEATURES = [
  { icon: ICONS.voice, title: "Odia voice in and out", body: "Speak a doubt in Odia and listen to the answer read aloud." },
  { icon: ICONS.offline, title: "Works offline", body: "The home-visit checklist and practice quizzes keep working with no signal." },
  { icon: ICONS.shield, title: "AI switched off on danger signs", body: "Mention a danger sign and the AI is not used: fixed NHM referral steps only." },
  { icon: ICONS.vaccine, title: "Vaccines due", body: "Enter a child's date of birth to see which vaccines are due next." },
  { icon: ICONS.mother, title: "Postnatal checklist", body: "A home-visit checklist for the mother after delivery, alongside pregnancy and newborn visits." },
  { icon: ICONS.cards, title: "Flashcards", body: "Odia health-term flashcards that bring back the words you keep missing." },
  { icon: ICONS.receipt, title: "Signed cost receipts", body: "Every AI answer shows a signed receipt of what it cost, from the Prune gateway." },
];

function VisitPreview() {
  const rows = [
    { label: EN["anc.bleeding"], on: false },
    { label: EN["anc.headache_vision"], on: true },
    { label: EN["anc.ifa"], on: true },
  ];
  return (
    <Card className="relative mx-auto w-full max-w-sm" aria-hidden>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-ink">{EN["type.anc"]}</p>
          <p className="text-xs text-muted">{EN["type.anc.sub"]}</p>
        </div>
        <Badge tone="neutral">Example</Badge>
      </div>
      <ul className="mt-4 space-y-2">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-3 rounded-xl border border-line bg-paper/60 px-3 py-2.5 text-sm">
            <span
              className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${r.on ? "border-brand bg-brand text-white" : "border-black/20 bg-white"}`}
            >
              {r.on && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              )}
            </span>
            <span className="text-ink">{r.label}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 rounded-xl bg-danger px-4 py-3 text-sm text-white">
        <p className="font-semibold">Refer now · call 108</p>
        <p className="mt-0.5 text-white/90">{EN["action.red"]}</p>
      </div>
    </Card>
  );
}

function Stat({ value, label, sub, tone = "ink" }: { value: string; label: string; sub?: string; tone?: "ink" | "accent" }) {
  return (
    <div className="rounded-xl bg-paper p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-1 text-3xl font-semibold tabular-nums ${tone === "accent" ? "text-accent" : "text-ink"}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export default function Home() {
  const r = loadResults();
  const hg = healthGap(r);
  const danger = r.health?.by_topic?.fever_danger_signs;
  const dangerName = HEALTH_TOPICS.find((t) => t.key === "fever_danger_signs")?.en ?? "Fever and danger signs";

  return (
    <div>
      {/* ---------- Hero ---------- */}
      <section className="bleed -mt-6 sm:-mt-10 bg-gradient-to-b from-brand-soft/70 via-paper to-paper">
        <div className="container-wide grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[1.15fr_1fr]">
          <div className="space-y-6">
            <div className="animate-rise flex flex-wrap items-center gap-3">
              <Logo size={44} withWordmark />
              <Badge tone="brand">For ASHA workers in Odisha</Badge>
            </div>
            <div className="animate-rise rise-delay-1 space-y-3">
              <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold leading-[1.08] tracking-tight text-ink text-balance">
                Safe home visits and daily practice, <span className="text-brand">in Odia.</span>
              </h1>
              <p className="odia text-xl sm:text-2xl font-medium text-brand-strong">ଓଡ଼ିଆରେ ନିରାପଦ ଘର ପରିଦର୍ଶନ ଓ ଅଭ୍ୟାସ</p>
            </div>
            <p className="animate-rise rise-delay-2 max-w-xl text-base sm:text-lg text-muted leading-relaxed">
              For ASHA community health workers in Odisha: a home-visit checklist that flags NHM danger signs and tells you
              when to call 108, plus short Odia practice and a doubt desk.
            </p>
            <div className="animate-rise rise-delay-3 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button href="/visit" size="lg">
                  Start a home visit <span className="odia text-white/90">· ଘର ପରିଦର୍ଶନ</span>
                </Button>
                <Button href="/practice" size="lg" variant="secondary">
                  Practice 10 minutes <span className="odia">· ଅଭ୍ୟାସ</span>
                </Button>
              </div>
              <div className="flex flex-wrap gap-1 sm:gap-2">
                <Button href="/ask" variant="ghost">
                  Ask a doubt <span aria-hidden>→</span>
                </Button>
                <Button href="/proof" variant="ghost">
                  See the proof <span aria-hidden>→</span>
                </Button>
              </div>
            </div>
          </div>
          <div className="animate-rise rise-delay-4">
            <VisitPreview />
          </div>
        </div>
      </section>

      <div className="bleed">
        <div className="container-wide space-y-20 pt-6 pb-4">
          {/* ---------- How it works ---------- */}
          <section className="space-y-8" aria-labelledby="how">
            <SectionHeading id="how" eyebrow="How it works · କିପରି କାମ କରେ" title="Three steps on every visit" />
            <ol className="grid gap-4 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <Card as="li" key={s.title} className="relative">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand">{s.icon}</span>
                    <span className="text-sm font-semibold text-muted">Step {i + 1}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-ink">{s.title}</h3>
                  <p className="odia text-sm text-brand-strong">{s.odia}</p>
                  <p className="mt-2 text-sm text-muted leading-relaxed">{s.body}</p>
                </Card>
              ))}
            </ol>
          </section>

          {/* ---------- Why it matters ---------- */}
          {(hg || danger) && (
            <section className="space-y-8" aria-labelledby="why">
              <SectionHeading
                id="why"
                tone="accent"
                eyebrow="Why it matters · କାହିଁକି"
                title="The same AI is measurably worse in Odia"
                description={`We asked the same model the same ${hg?.n ?? HEALTH_QUESTIONS.length} ASHA-level health questions in English and in Odia. That gap is why the danger-sign step uses fixed rules, not AI.`}
              />
              <div className="grid gap-4 md:grid-cols-2">
                {hg && (
                  <Card tone="accent">
                    <p className="text-sm font-semibold text-ink">All {hg.n ?? HEALTH_QUESTIONS.length} health questions</p>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <Stat label="English" value={`${hg.en.toFixed(1)}%`} />
                      <Stat label="Odia" value={`${hg.or.toFixed(1)}%`} tone="accent" />
                    </div>
                    <p className="mt-3 text-sm text-muted">{hg.gap.toFixed(1)} points lower in Odia.</p>
                  </Card>
                )}
                {danger && (
                  <Card tone="accent">
                    <p className="text-sm font-semibold text-ink">{dangerName} questions</p>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <Stat label="English" value={`${toPct(danger.en).toFixed(0)}%`} />
                      <Stat label="Odia" value={`${toPct(danger.or).toFixed(0)}%`} tone="accent" />
                    </div>
                    <p className="mt-3 text-sm text-muted">n = {danger.n}. The topic where a wrong answer costs most.</p>
                  </Card>
                )}
              </div>
              <Link href="/proof" className="inline-flex min-h-11 items-center gap-1 font-medium text-brand underline underline-offset-4 hover:text-brand-strong">
                See the full method and data <span aria-hidden>→</span>
              </Link>
            </section>
          )}

          {/* ---------- Features ---------- */}
          <section className="space-y-8" aria-labelledby="features">
            <SectionHeading id="features" eyebrow="What's inside · ବିଶେଷତା" title="Built for a phone in the field" />
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((f) => (
                <Card as="li" key={f.title}>
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand">{f.icon}</span>
                  <h3 className="mt-4 font-semibold text-ink">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted leading-relaxed">{f.body}</p>
                </Card>
              ))}
            </ul>
          </section>

          {/* ---------- Safety ---------- */}
          <section aria-labelledby="safety">
            <Card tone="danger" className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-danger">{ICONS.shield}</span>
              <div className="space-y-1">
                <h2 id="safety" className="text-lg font-semibold text-ink">
                  Not a doctor <span className="odia font-medium">· ଏହା ଡାକ୍ତର ନୁହେଁ</span>
                </h2>
                <p className="text-sm text-ink/80 leading-relaxed">
                  Shikhya is a training aid. It does not diagnose or prescribe, and AI answers can be wrong. When you see a
                  danger sign, call 108 or take the person to the nearest health facility, and inform your ANM.
                </p>
              </div>
            </Card>
          </section>
        </div>
      </div>

      <Footer />
    </div>
  );
}
