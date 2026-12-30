import { useState } from "react";

// A nichrome wire in series with a small bulb on a 6 volt battery.
const VOLTS = 6;
const BULB_OHMS = 8;
const OHMS_PER_METRE = 5.5;
const MIN = 0.5;
const MAX = 5;

const current = (metres: number) => VOLTS / (BULB_OHMS + OHMS_PER_METRE * metres);
/** Power in the bulb goes with the square of the current. */
const glow = (metres: number) => (current(metres) / current(MIN)) ** 2;

function coil(metres: number) {
  const turns = Math.round(2 + metres * 3);
  const [from, to, y] = [70, 270, 62];
  const step = (to - from) / turns;
  let d = `M${from} ${y}`;
  for (let i = 0; i < turns; i++) {
    const x = from + i * step;
    d += ` C${x + step * 0.2} ${y - 46} ${x + step * 0.8} ${y - 46} ${x + step * 0.5} ${y} S${x + step * 0.7} ${y + 22} ${x + step} ${y}`;
  }
  return d;
}

/** A small working experiment: a longer wire resists more, so the bulb dims. */
export function BulbLab() {
  const [metres, setMetres] = useState(1);
  const bright = glow(metres);
  const ohms = OHMS_PER_METRE * metres;
  return (
    <div>
      <svg viewBox="20 0 400 232" className="w-full overflow-visible" role="img" aria-label={`A battery, ${metres} metres of wire and a bulb at ${Math.round(bright * 100)}% of full brightness`}>
        <circle cx="346" cy="124" r={48 + 50 * bright} fill="oklch(90% 0.16 92)" opacity={0.12 + 0.3 * bright} />
        <g fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M270 62 H346 V92" />
          <path d="M346 178 V214 H70 V166" />
          <path d="M70 106 V62" />
          <path d={coil(metres)} stroke="var(--color-aim)" />
        </g>
        <g>
          <rect x="42" y="106" width="56" height="60" rx="8" fill="white" />
          <rect x="58" y="97" width="24" height="10" rx="3" fill="white" />
          <text x="70" y="143" textAnchor="middle" className="fill-(--color-foreground) font-display text-[19px] font-bold">6 V</text>
        </g>
        <g>
          <circle cx="346" cy="124" r="36" fill={`color-mix(in oklab, oklch(91% 0.17 95) ${Math.round(8 + 92 * bright)}%, oklch(52% 0.06 155))`} stroke="white" strokeWidth="4" />
          <path d="M334 142 L339 116 L346 128 L353 116 L358 142" fill="none" stroke="oklch(35% 0.06 60)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="332" y="158" width="28" height="21" rx="4" fill="white" />
        </g>
      </svg>
      <label className="mt-2 block">
        <span className="flex items-baseline justify-between gap-4 text-lg font-semibold">
          <span>Wire: {metres.toFixed(1)} m</span>
          <span>{ohms.toFixed(1)} ohms</span>
        </span>
        <input
          type="range"
          min={MIN}
          max={MAX}
          step={0.1}
          value={metres}
          onChange={(e) => setMetres(Number(e.target.value))}
          className="mt-2 h-11 w-full cursor-pointer accent-(--color-aim)"
          aria-label="Length of the wire in metres"
        />
      </label>
    </div>
  );
}
