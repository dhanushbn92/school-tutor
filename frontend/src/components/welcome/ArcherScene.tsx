import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Pause, Play, Target as TargetIcon } from "lucide-react";
import drawnPlate from "@/assets/welcome/archer.webp";
import releasedPlate from "@/assets/welcome/archer-released.webp";
import arrowImage from "@/assets/welcome/archer-arrow.webp";
import {
  ARROW,
  ROUND,
  SCENE,
  STRING,
  TARGET,
  arrowTransform,
  distance,
  flight,
  landing,
  verdict,
  type Hit,
  type Point,
} from "@/components/welcome/archery";
import { cn } from "@/lib/utils";

/** What happens in one shot, in order, with how long each part takes (ms). */
type Phase = "draw" | "aim" | "fly" | "land" | "cheer";
const LASTS: Record<Phase, number> = { draw: 520, aim: 620, fly: 560, land: 900, cheer: 2400 };

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * The young archer at practice. He shoots again and again: the first arrows
 * miss, the later ones close in, and after a hit in the centre a new round
 * begins. Visitors can tap the scene to choose where the next arrow goes.
 *
 * At full draw the picture is the painting itself. Once the arrow leaves, it
 * swaps to a copy without the arrow and string, and both are drawn on top.
 */
export function ArcherScene({ className, onCentre }: { className?: string; onCentre?: () => void }) {
  const [stuck, setStuck] = useState<Hit[]>([]);
  const [cheering, setCheering] = useState(false);
  const [playing, setPlaying] = useState(() => !reducedMotion());

  const root = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLImageElement>(null);
  const string = useRef<SVGPolylineElement>(null);
  const arrow = useRef<SVGGElement>(null);
  const target = useRef<SVGGElement>(null);

  // The running shot lives in a ref: it changes every frame, React need not know.
  const shot = useRef({ phase: "aim" as Phase, at: 0, count: 0, to: landing(ROUND[0]), wish: null as Point | null, once: false });
  const centre = useRef(onCentre);
  useEffect(() => {
    centre.current = onCentre;
  }, [onCentre]);

  const paint = useCallback(() => {
    const { phase, at, to } = shot.current;
    const t = Math.min(1, at / LASTS[phase]);
    const nock: Point = { x: STRING.rest, y: STRING.hand[1] };
    let flying: ReturnType<typeof flight> | null = null;
    let seen = 1;

    if (phase === "draw") {
      const back = (STRING.rest - STRING.hand[0]) * (1 - easeInOut(t));
      nock.x = STRING.hand[0] + back;
      // The new arrow shows once its tip is inside the frame.
      seen = Math.max(0, Math.min(1, (170 - back) / 80));
      flying = { x: ARROW.tipX + back, y: ARROW.tipY - back * 0.085, scale: 1, angle: ARROW.angle };
    } else if (phase === "fly") {
      // The string snaps forward, then hums.
      const snap = Math.min(1, at / 45);
      nock.x = STRING.hand[0] + (STRING.rest - STRING.hand[0]) * snap + (snap === 1 ? 24 * Math.exp(-(at - 45) / 130) * Math.sin(at / 14) : 0);
      flying = flight(to, t);
    }

    plate.current!.style.opacity = phase === "aim" ? "1" : "0";
    string.current!.setAttribute(
      "points",
      phase === "aim" ? "" : `${STRING.top.join(",")} ${nock.x.toFixed(1)},${nock.y} ${STRING.bottom.join(",")}`,
    );
    arrow.current!.style.opacity = flying ? String(seen) : "0";
    if (flying) arrow.current!.setAttribute("transform", arrowTransform(flying));

    // The target rocks on its legs when it is hit.
    const hit = phase === "land" && distance(to) <= 1.05;
    const rock = hit ? 2.4 * Math.exp(-at / 170) * Math.sin(at / 34) : 0;
    target.current!.setAttribute("transform", `rotate(${rock.toFixed(2)} ${TARGET.x} 725)`);
  }, []);

  const next = useCallback((phase: Phase) => {
    const s = shot.current;
    s.phase = phase;
    s.at = 0;
    if (phase === "fly") {
      s.to = landing(s.wish ?? ROUND[Math.min(s.count, ROUND.length - 1)]);
      s.wish = null;
    } else if (phase === "land") {
      s.count += 1;
      const hit = s.to;
      setStuck((all) => [...all, hit]);
    } else if (phase === "cheer") {
      setCheering(true);
      centre.current?.();
    } else if (phase === "draw" && s.count > 0 && distance(s.to) < 0.18) {
      s.count = 0;
      setStuck([]);
      setCheering(false);
    }
  }, []);

  const step = useCallback(
    (ms: number) => {
      const s = shot.current;
      s.at += ms;
      if (s.at >= LASTS[s.phase]) {
        const over = s.at - LASTS[s.phase];
        if (s.phase === "draw") next("aim");
        else if (s.phase === "aim") next("fly");
        else if (s.phase === "fly") next("land");
        else if (s.phase === "land") next(distance(s.to) < 0.18 ? "cheer" : "draw");
        else next("draw");
        shot.current.at = over;
      }
      paint();
    },
    [next, paint],
  );

  useEffect(() => {
    paint();
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(root.current!);
    const tick = (now: number) => {
      // A tab left in the background must not jump ahead when it returns.
      // Nor can the first frame count backwards: its time may be before `last`.
      const ms = Math.max(0, Math.min(50, now - last));
      last = now;
      if (visible) step(ms);
      if (shot.current.once && shot.current.phase === "aim" && shot.current.at > 0) {
        shot.current.once = false;
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, [playing, paint, step]);

  /** Lets go of the arrow now, towards `to` if given. */
  function shoot(to: Point | null) {
    const s = shot.current;
    s.wish = to;
    if (s.phase === "aim") next("fly");
    if (!playing) {
      s.once = true;
      setPlaying(true);
    }
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    const box = root.current!.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * SCENE.width;
    const y = ((e.clientY - box.top) / box.height) * SCENE.height;
    // Anywhere to the right of the bow is a place he can shoot at.
    shoot(x > 850 && y > 380 && y < 780 ? { x, y } : null);
  }

  const last = stuck.at(-1);

  return (
    // A frame that shows the archer and the target and leaves out the empty right side.
    <div className={cn("relative isolate aspect-20/19 select-none overflow-hidden rounded-[2rem] bg-(--color-secondary)", className)}>
      <div ref={root} onPointerDown={onPointerDown} className="absolute -left-[5%] top-0 aspect-3/2 w-[147%] cursor-crosshair touch-manipulation">
        <div className="absolute inset-0">
          <img
            src={releasedPlate}
            alt="A painting of a young archer in a gurukul garden, practising at a target across the field"
            className="absolute inset-0 h-full w-full"
            draggable={false}
          />
          <img ref={plate} src={drawnPlate} alt="" className="absolute inset-0 h-full w-full" draggable={false} fetchPriority="high" />
        </div>
        <svg viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <clipPath id="archer-shaft">
              <rect x={ARROW.x} y={ARROW.y - 40} width={472} height={ARROW.h + 80} />
            </clipPath>
          </defs>
          {cheering && (
            <g className="centre-burst" style={{ transformOrigin: `${TARGET.x}px ${TARGET.y}px` }}>
              {Array.from({ length: 14 }, (_, i) => (
                <line
                  key={i}
                  x1={TARGET.x}
                  y1={TARGET.y - 104}
                  x2={TARGET.x}
                  y2={TARGET.y - 104 - (i % 2 ? 22 : 40)}
                  transform={`rotate(${(i * 360) / 14} ${TARGET.x} ${TARGET.y})`}
                  stroke={i % 2 ? "var(--color-azure)" : "var(--color-aim)"}
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              ))}
            </g>
          )}
          <g ref={target}>
            {stuck.map((hit, i) => (
              // The head is inside the target or the ground, so only the shaft shows.
              <g key={i} transform={arrowTransform({ ...hit, x: hit.x + 10 * Math.cos((hit.angle * Math.PI) / 180), y: hit.y + 10 * Math.sin((hit.angle * Math.PI) / 180) })}>
                <image href={arrowImage} x={ARROW.x} y={ARROW.y} width={ARROW.w} height={ARROW.h} clipPath="url(#archer-shaft)" />
              </g>
            ))}
          </g>
          <polyline ref={string} fill="none" stroke="oklch(40% 0.05 50)" strokeWidth="3" strokeLinejoin="round" />
          <g ref={arrow} style={{ opacity: 0 }}>
            <image href={arrowImage} x={ARROW.x} y={ARROW.y} width={ARROW.w} height={ARROW.h} />
          </g>
        </svg>
      </div>

      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-end gap-2 sm:inset-x-4 sm:bottom-4">
        <p aria-hidden className="whitespace-nowrap rounded-full bg-white/90 px-4 pb-1 pt-1.5 text-center text-sm font-bold leading-tight sm:text-base">
          {last ? `Try ${stuck.length}: ${verdict(last)}` : "Try 1"}
        </p>
        <div className="pointer-events-auto flex gap-1.5">
          <button
            type="button"
            onClick={() => shoot(null)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-(--color-primary) px-5 pt-0.5 font-semibold text-white hover:bg-(--color-foreground) focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--color-ring)"
          >
            <TargetIcon className="h-4 w-4" aria-hidden />
            Shoot
          </button>
          <button
            type="button"
            aria-label={playing ? "Pause the archer" : "Let the archer practise"}
            onClick={() => setPlaying(!playing)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 hover:bg-(--color-secondary) focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--color-ring)"
          >
            {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          </button>
        </div>
      </div>
    </div>
  );
}
