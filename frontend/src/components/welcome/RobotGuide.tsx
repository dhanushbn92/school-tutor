import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { MascotFigure } from "@/components/mascot/MascotFigure";
import { MascotMotion } from "@/components/mascot/MascotMotion";
import { GUIDE, type Choice } from "@/components/welcome/guide";
import { GREETING_POSE, MOOD_POSES } from "@/lib/mascotPoses";
import { cn } from "@/lib/utils";

const THINKING_MS = 550;

const CHOICE =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 pb-1.5 pt-2 text-left font-semibold leading-snug transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--color-ring)";

/** The robot, and a conversation made only of choices. */
export function RobotGuide({ cheer, className }: { cheer: boolean; className?: string }) {
  const [path, setPath] = useState<{ step: string; said?: string }[]>([{ step: "start" }]);
  const [thinking, setThinking] = useState(false);
  const message = useRef<HTMLParagraphElement>(null);
  const asked = useRef(false);
  const now = path[path.length - 1];
  const step = GUIDE[now.step];
  const visited = new Set(path.map((p) => p.step));

  useEffect(() => {
    if (!thinking) return;
    const timer = setTimeout(() => setThinking(false), THINKING_MS);
    return () => clearTimeout(timer);
  }, [thinking]);

  // The pressed button is gone once the reply is in, so move on to the reply.
  useEffect(() => {
    if (!thinking && asked.current) message.current?.focus({ preventScroll: true });
  }, [thinking]);

  function go(to: { step: string; said?: string }[]) {
    asked.current = true;
    setPath(to);
    setThinking(true);
  }

  const mood = cheer ? "VICTORY" : thinking ? "DRAWN" : path.length === 1 ? null : path.length % 2 ? "HINT" : "FIRES";
  const pose = mood ? MOOD_POSES[mood] : GREETING_POSE;

  return (
    <section aria-label="Ask the learning buddy" className={cn("flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3", className)}>
      <MascotMotion />
      <MascotFigure
        key={mood ?? "hello"}
        pose={pose}
        label={`The learning buddy robot, ${pose.description}`}
        className={`mascot-${pose.motion} -ml-2 h-32 w-auto shrink-0 self-start lg:h-28 xl:h-44`}
      />
      <div className="pointer-events-auto relative w-full min-w-0 rounded-3xl rounded-tl-md sm:flex-1 bg-white p-4 shadow-[0_18px_50px_-18px_oklch(41%_0.175_262/0.4)] sm:p-5">
        {now.said && (
          <p className="mb-3 ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-md bg-(--color-secondary) px-4 pb-1.5 pt-2 font-semibold leading-snug">
            {now.said}
          </p>
        )}
        <div aria-live="polite">
          {thinking ? (
            <p className="flex h-7 items-center gap-1.5" aria-label="Thinking">
              {[0, 1, 2].map((i) => (
                <span key={i} className="guide-dot h-2.5 w-2.5 rounded-full bg-(--color-azure)" style={{ animationDelay: `${i * 120}ms` }} />
              ))}
            </p>
          ) : (
            <p ref={message} tabIndex={-1} className="guide-in text-lg leading-snug outline-none">
              {step.say}
            </p>
          )}
        </div>
        {!thinking && (
          <div className="guide-in mt-4 flex flex-wrap gap-2">
            {step.choices.map((c) => (
              <ChoiceButton
                key={c.label}
                choice={c}
                seen={Boolean(c.to && visited.has(c.to))}
                onPick={() => go([...path, { step: c.to!, said: c.label }])}
              />
            ))}
          </div>
        )}
        {path.length > 1 && !thinking && (
          <div className="mt-3 flex gap-5 text-[0.95rem] text-(--color-muted-foreground)">
            <button type="button" onClick={() => go(path.slice(0, -1))} className="inline-flex min-h-11 items-center gap-1.5 rounded hover:text-(--color-foreground) focus-visible:outline-3 focus-visible:outline-(--color-ring)">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back
            </button>
            <button type="button" onClick={() => go([{ step: "start" }])} className="inline-flex min-h-11 items-center gap-1.5 rounded hover:text-(--color-foreground) focus-visible:outline-3 focus-visible:outline-(--color-ring)">
              <RotateCcw className="h-4 w-4" aria-hidden />
              Start again
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function ChoiceButton({ choice, seen, onPick }: { choice: Choice; seen: boolean; onPick: () => void }) {
  if (choice.href?.startsWith("#")) {
    return (
      <a href={choice.href} className={cn(CHOICE, "border-(--color-primary) bg-(--color-primary) text-white hover:bg-(--color-foreground)")}>
        {choice.label}
        <ArrowDown className="h-4 w-4 shrink-0" aria-hidden />
      </a>
    );
  }
  if (choice.href) {
    return (
      <Link to={choice.href} className={cn(CHOICE, "border-(--color-primary) bg-(--color-primary) text-white hover:bg-(--color-foreground)")}>
        {choice.label}
        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={onPick}
      className={cn(CHOICE, "border-(--color-input) hover:border-(--color-primary) hover:bg-(--color-secondary)", seen && "text-(--color-muted-foreground)")}
    >
      {choice.label}
    </button>
  );
}
