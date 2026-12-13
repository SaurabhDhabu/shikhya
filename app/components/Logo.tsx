type LogoProps = { size?: number; withWordmark?: boolean; className?: string };

/**
 * Shikhya brand mark: a diya (lamp of learning) in deep teal with a saffron flame.
 * Source of truth: public/brand/logo-mark.svg. Keep the two in sync.
 */
export default function Logo({ size = 32, withWordmark = true, className }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        role={withWordmark ? undefined : "img"}
        aria-hidden={withWordmark ? true : undefined}
        aria-label={withWordmark ? undefined : "Shikhya"}
        className="shrink-0"
      >
        <path d="M32 3C38 11.5 42.5 18 42.5 24A10.5 10.5 0 0 1 21.5 24C21.5 18 26 11.5 32 3Z" fill="#E39B3A" />
        <path d="M32 17.5C34.6 21 36.2 23.6 36.2 26A4.2 4.2 0 0 1 27.8 26C27.8 23.6 29.4 21 32 17.5Z" fill="#FAF6EE" />
        <path d="M3 34.5Q32 42 61 34.5C59 50 47 60 32 60C17 60 5 50 3 34.5Z" fill="#0f6b5f" />
        <path d="M11 41.5Q32 46.5 53 41.5" fill="none" stroke="#FAF6EE" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      {withWordmark && (
        <span className="font-semibold text-brand leading-none" style={{ fontSize: Math.max(16, size * 0.56) }}>
          Shikhya
        </span>
      )}
    </span>
  );
}
