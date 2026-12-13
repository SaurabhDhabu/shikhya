import Link from "next/link";
import { MILU, headlineGap, healthGap, loadResults, pText, toPct } from "@/lib/results";
import { HEALTH_QUESTIONS, HEALTH_TOPICS } from "@/lib/health";

const CARDS = [
  {
    href: "/visit",
    title: "Home visit checklist",
    odia: "ଘର ପରିଦର୍ଶନ ଚେକଲିଷ୍ଟ",
    body: "Tick what you see on a pregnancy, newborn or sick-child visit. NHM danger signs turn the banner red: refer now, call 108. Rule-based, no AI.",
  },
  {
    href: "/practice",
    title: "Practice",
    odia: "ଅଭ୍ୟାସ",
    body: `Short Odia quizzes on ${HEALTH_TOPICS.length} ASHA topics. The next question comes from your weakest topic, with an Odia explanation on tap.`,
  },
  {
    href: "/ask",
    title: "Ask a doubt",
    odia: "ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ",
    body: "Type a doubt in Odia and get a simple Odia answer. Mention a danger sign and it tells you to refer to the ANM first.",
  },
];

function Measuring() {
  return <span className="text-base font-medium text-muted">measuring…</span>;
}

export default function Home() {
  const r = loadResults();
  const hg = healthGap(r);
  const sg = headlineGap(r);
  const fidelity = r.health?.e4?.fidelity_pct;
  return (
    <div className="space-y-10">
      <section className="pt-2 sm:pt-10 space-y-5">
        <p className="odia text-brand text-lg font-medium">ଆଶା ଦିଦିଙ୍କ ପାଇଁ ଓଡ଼ିଆରେ ତାଲିମ ଓ ସହାୟତା</p>
        <h1 className="text-3xl sm:text-5xl font-semibold leading-tight tracking-tight text-ink">
          An Odia AI tutor for ASHA workers{" "}
          <span className="text-accent">that measures its own accuracy.</span>
        </h1>
        <p className="odia text-lg text-ink">
          ଘର ପରିଦର୍ଶନ ଚେକଲିଷ୍ଟ, ଛୋଟ ଅଭ୍ୟାସ ଓ ସନ୍ଦେହ ସମାଧାନ। ବିପଦ ସଙ୍କେତ ଦେଖିଲେ ସର୍ବଦା ANM କୁ ରେଫର କରନ୍ତୁ।
        </p>
        <p className="text-muted text-base sm:text-lg max-w-2xl">
          Mobile Academy gives ASHAs audio lessons. Shikhya adds an Odia AI tutor that measures its own accuracy, checks
          every home visit against NHM danger signs, and always says when to refer to the ANM.
        </p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Link href="/visit" className="min-h-12 inline-flex items-center justify-center rounded-full bg-brand px-6 py-3 text-white font-medium shadow-sm hover:opacity-90">
            Start a home visit <span className="odia ml-1">· ଘର ପରିଦର୍ଶନ</span>
          </Link>
          <Link href="/practice" className="min-h-12 inline-flex items-center justify-center rounded-full border border-brand/30 bg-white px-6 py-3 text-brand font-medium hover:bg-brand-soft">
            Practise <span className="odia ml-1">· ଅଭ୍ୟାସ</span>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {CARDS.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="group rounded-2xl bg-white p-5 border border-black/5 shadow-sm hover:shadow-md hover:border-brand/30 transition"
          >
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold">{c.title}</h2>
              <span className="text-brand group-hover:translate-x-0.5 transition" aria-hidden>→</span>
            </div>
            <p className="odia text-brand text-sm">{c.odia}</p>
            <p className="mt-2 text-sm text-muted leading-relaxed">{c.body}</p>
          </Link>
        ))}
      </section>

      <section className="space-y-4" aria-labelledby="why">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">Why · କାହିଁକି</p>
          <h2 id="why" className="text-xl sm:text-2xl font-semibold">AI is measurably worse in Odia. So we measure it.</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-accent/30 bg-white p-5 shadow-sm space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">Our measurement · ASHA health questions</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-paper p-3">
                <p className="text-xs uppercase tracking-wide text-muted">English</p>
                <p className="text-2xl font-semibold tabular-nums">{hg ? `${hg.en.toFixed(1)}%` : <Measuring />}</p>
              </div>
              <div className="rounded-xl bg-paper p-3">
                <p className="text-xs uppercase tracking-wide text-muted">
                  Odia <span className="odia normal-case">· ଓଡ଼ିଆ</span>
                </p>
                <p className="text-2xl font-semibold tabular-nums text-accent">{hg ? `${hg.or.toFixed(1)}%` : <Measuring />}</p>
              </div>
            </div>
            <p className="text-sm text-muted">
              {hg
                ? `Same model, same ${hg.n ?? HEALTH_QUESTIONS.length} questions: a ${hg.gap.toFixed(1)}-point drop in Odia${hg.p !== undefined ? ` (${pText(hg.p)})` : ""}.`
                : `Same model on our ${HEALTH_QUESTIONS.length} ASHA-level questions, English vs Odia. The eval is running now.`}{" "}
              Translation fidelity:{" "}
              {fidelity !== undefined ? <span className="font-semibold text-ink">{toPct(fidelity).toFixed(1)}%</span> : "measuring…"}.
            </p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Published benchmark (not ours) · MILU</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-paper p-3">
                <p className="text-xs uppercase tracking-wide text-muted">English</p>
                <p className="text-2xl font-semibold tabular-nums">{MILU.en.toFixed(1)}%</p>
              </div>
              <div className="rounded-xl bg-paper p-3">
                <p className="text-xs uppercase tracking-wide text-muted">Odia</p>
                <p className="text-2xl font-semibold tabular-nums text-accent">{MILU.or.toFixed(1)}%</p>
              </div>
            </div>
            <p className="text-sm text-muted">
              {MILU.model} on general-knowledge questions, from the {MILU.cite}. Not medical, and not run by us.
            </p>
          </div>
        </div>
        {sg && (
          <p className="text-sm text-muted">
            Method check on a science set: {sg.en.toFixed(1)}% English vs {sg.or.toFixed(1)}% Odia (n = {sg.n}).{" "}
            <Link href="/proof" className="text-brand underline underline-offset-4">See the proof →</Link>
          </p>
        )}
      </section>
    </div>
  );
}
