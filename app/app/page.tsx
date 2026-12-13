import Link from "next/link";

const CARDS = [
  {
    href: "/practice",
    title: "Practice",
    odia: "ଅଭ୍ୟାସ",
    body: "NEET-style MCQs in Odia, with the English original one tap away and an Odia explanation for every answer.",
  },
  {
    href: "/ask",
    title: "Ask a doubt",
    odia: "ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ",
    body: "Type your doubt in Odia. Get a simple Odia answer grounded in Adaption Odia notes, with a signed cost receipt.",
  },
  {
    href: "/proof",
    title: "Proof",
    odia: "ପ୍ରମାଣ",
    body: "The measured gap between English and Odia, what closed it, and what every AI call cost.",
  },
];

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="pt-4 sm:pt-10 space-y-5">
        <p className="odia text-brand text-lg font-medium">ମାତୃଭାଷାରେ ବିଜ୍ଞାନ</p>
        <h1 className="text-3xl sm:text-5xl font-semibold leading-tight tracking-tight text-ink">
          AI is worse in Odia than English.
          <br />
          <span className="text-brand">Shikhya measures the gap and closes it.</span>
        </h1>
        <p className="text-muted text-base sm:text-lg max-w-xl">
          For Class 11-12 Odia-medium students preparing for NEET and JEE.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/practice" className="rounded-full bg-brand px-6 py-3 text-white font-medium shadow-sm hover:opacity-90">
            Start practising
          </Link>
          <Link href="/proof" className="rounded-full border border-brand/30 bg-white px-6 py-3 text-brand font-medium hover:bg-brand-soft">
            See the proof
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
    </div>
  );
}
