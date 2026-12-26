import type { Arrow } from "@/lib/arrows";

/** The target from the logo, from the outside in. */
const BANDS = [
  { r: 196, fill: "var(--color-azure)" },
  { r: 158, fill: "white" },
  { r: 120, fill: "oklch(56% 0.18 256)" },
  { r: 82, fill: "white" },
  { r: 46, fill: "var(--color-aim)" },
];

/**
 * The big target with real arrows in it. Pages pass one arrow per thing the
 * learner did (a day practised, a question answered), never decoration. The
 * one exception is the sign-in pages, where a single arrow makes the logo.
 */
export function TargetScene({
  arrows,
  label,
  className,
}: {
  arrows: Arrow[];
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 400 400"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
      overflow="visible"
    >
      {BANDS.map((b) => (
        <circle key={b.r} cx="200" cy="200" r={b.r} fill={b.fill} />
      ))}
      {arrows.map((a, i) => (
        <g key={i} transform={`translate(${a.x} ${a.y}) rotate(${a.lean})`}>
          <g className="arrow-land" style={{ animationDelay: `${250 + i * 110}ms` }}>
            <ArrowShape />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Drawn with its tip at the origin and the shaft leaning down to the left. */
function ArrowShape() {
  return (
    <g transform="rotate(135)">
      <line x1="6" y1="9" x2="116" y2="9" stroke="oklch(24% 0.05 262)" strokeOpacity="0.16" strokeWidth="6" strokeLinecap="round" />
      <line x1="0" y1="0" x2="124" y2="0" stroke="oklch(24% 0.05 262)" strokeWidth="5" strokeLinecap="round" />
      <path d="M88 0 L104 -13 H134 L122 0 Z" fill="oklch(24% 0.05 262)" />
      <path d="M88 0 L104 13 H134 L122 0 Z" fill="oklch(84% 0.09 235)" />
    </g>
  );
}
