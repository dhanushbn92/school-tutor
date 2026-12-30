import drawnPlate from "@/assets/welcome/archer.webp";
import arrowImage from "@/assets/welcome/archer-arrow.webp";
import { ARROW, SCENE, arrowTransform, landing } from "@/components/welcome/archery";
import { cn } from "@/lib/utils";

/** Where the arrow for each practice day of the week lands, near the centre. */
const DAY_HITS = [
  { x: 961, y: 560 },
  { x: 982, y: 584 },
  { x: 940, y: 540 },
  { x: 976, y: 533 },
  { x: 943, y: 588 },
  { x: 1000, y: 556 },
  { x: 926, y: 566 },
];

/** The archer from the welcome page, with one arrow in his target per day practised this week. */
export function PracticeField({ days, className }: { days: number; className?: string }) {
  return (
    <div aria-hidden className={cn("overflow-hidden", className)}>
      <div className="absolute right-0 top-[44%] aspect-3/2 w-[34rem] -translate-y-[44%] translate-x-[29%]">
        <img src={drawnPlate} alt="" className="h-full w-full" draggable={false} />
        <svg viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} className="absolute inset-0 h-full w-full">
          <defs>
            <clipPath id="field-shaft">
              <rect x={ARROW.x} y={ARROW.y - 40} width={472} height={ARROW.h + 80} />
            </clipPath>
          </defs>
          {DAY_HITS.slice(0, days).map((p, i) => (
            <g key={i} transform={arrowTransform(landing(p))}>
              <image href={arrowImage} x={ARROW.x} y={ARROW.y} width={ARROW.w} height={ARROW.h} clipPath="url(#field-shaft)" />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
