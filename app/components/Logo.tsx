type LogoProps = { size?: number; withWordmark?: boolean; className?: string };

/** Shikhya brand mark (placeholder; final mark lands shortly with the same props). */
export default function Logo({ size = 32, withWordmark = true, className }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Shikhya logo">
        <circle cx="32" cy="32" r="32" fill="#0f6b5f" />
        <text x="32" y="44" textAnchor="middle" fontSize="34" fill="#FAF6EE" fontFamily="var(--font-noto-oriya), sans-serif">
          ଶ
        </text>
      </svg>
      {withWordmark && <span className="text-lg font-semibold text-brand leading-none">Shikhya</span>}
    </span>
  );
}
