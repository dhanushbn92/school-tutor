import { cn } from "@/lib/utils";

/** Coloured rings from the outside in: radius and stroke width on a 100 box. */
const RINGS = [
  { r: 44, w: 9 },
  { r: 29, w: 9 },
];
const BULLSEYE_R = 13;
/** Share of goals mastered at which the bullseye lights up (see lib/progress). */
const MASTERED_AT = 0.8;

/**
 * Mastery drawn as an archery target. The rings fill from the outside in with
 * the share of learning goals mastered; goals that were tried but not mastered
 * yet show as a lighter arc ahead of them. The bullseye lights up only when
 * the chapter or subject counts as mastered.
 */
export function Target({
  mastered,
  tried = mastered,
  color = "var(--color-primary)",
  size = 48,
  label,
  className,
}: {
  /** 0..1 share of goals mastered. */
  mastered: number;
  /** 0..1 share of goals attempted, mastered ones included. */
  tried?: number;
  color?: string;
  size?: number;
  /** Read out by screen readers; leave out when the text beside it says it. */
  label?: string;
  className?: string;
}) {
  const done = mastered >= MASTERED_AT;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("shrink-0", className)}
    >
      <g fill="none" transform="rotate(-90 50 50)">
        {RINGS.map((ring, i) => {
          const c = 2 * Math.PI * ring.r;
          const fill = (share: number) =>
            Math.min(1, Math.max(0, (share / MASTERED_AT) * RINGS.length - i));
          return (
            <g key={ring.r} strokeWidth={ring.w}>
              <circle cx="50" cy="50" r={ring.r} stroke={`color-mix(in oklab, ${color} 16%, white)`} />
              <Arc r={ring.r} c={c} share={fill(tried)} stroke={`color-mix(in oklab, ${color} 42%, white)`} />
              <Arc r={ring.r} c={c} share={fill(mastered)} stroke={color} />
            </g>
          );
        })}
      </g>
      <circle
        cx="50"
        cy="50"
        r={BULLSEYE_R}
        fill={done ? "var(--color-aim)" : `color-mix(in oklab, ${color} 16%, white)`}
      />
    </svg>
  );
}

function Arc({ r, c, share, stroke }: { r: number; c: number; share: number; stroke: string }) {
  if (share <= 0) return null;
  const drawn = share * c;
  return (
    <circle
      cx="50"
      cy="50"
      r={r}
      stroke={stroke}
      strokeDasharray={`${drawn} ${c}`}
      className="ring-fill"
      style={{ "--ring-from": drawn } as React.CSSProperties}
    />
  );
}
