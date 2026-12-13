import Link from "next/link";
import Logo from "@/components/Logo";

const LINKS = [
  { href: "/visit", label: "Home visit" },
  { href: "/practice", label: "Practice" },
  { href: "/ask", label: "Ask a doubt" },
  { href: "/proof", label: "Proof" },
];

const BUILT_WITH = ["Adaption", "Prune", "ArgosX", "Sarvam", "Vertex AI"];

/** Page-level footer (mounted by pages, not the layout): team, links, sponsors. */
export default function Footer() {
  return (
    <div className="bleed mt-16 -mb-6 sm:-mb-10 border-t border-line bg-white/70">
      <div className="container-wide grid gap-8 py-10 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo size={32} withWordmark />
          <p className="text-sm text-muted max-w-xs">
            Odia training and home-visit support for ASHA workers in Odisha. A training aid, not a doctor.
          </p>
          <p className="text-sm text-ink">
            Built by team <span className="font-semibold">NorthStar</span>
          </p>
        </div>
        <nav aria-label="Footer" className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Product</p>
          <ul className="space-y-2 text-sm">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-ink hover:text-brand underline-offset-4 hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Open source</p>
          <a
            href="https://github.com/SaurabhDhabu/shikhya"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink hover:text-brand"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
            </svg>
            SaurabhDhabu/shikhya
          </a>
          <p className="text-sm text-muted">Built with {BUILT_WITH.join(" · ")}</p>
        </div>
      </div>
    </div>
  );
}
