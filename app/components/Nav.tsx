"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import OfflineBadge from "@/components/OfflineBadge";
import Logo from "@/components/Logo";

const LINKS = [
  { href: "/visit", label: "Visit" },
  { href: "/practice", label: "Practice" },
  { href: "/ask", label: "Ask" },
  { href: "/proof", label: "Proof" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-10 bg-paper/90 backdrop-blur border-b border-black/5">
      <nav className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2" aria-label="Shikhya home">
          <Logo size={30} />
          <span className="odia text-base text-muted">ଶିକ୍ଷା</span>
        </Link>
        <div className="flex gap-0.5 sm:gap-1">
          {LINKS.map((l) => {
            const active = path?.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`px-2.5 sm:px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                  active ? "bg-brand text-white" : "text-ink hover:bg-brand-soft"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
      </nav>
      <OfflineBadge />
    </header>
  );
}
