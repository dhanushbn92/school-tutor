import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, X } from "lucide-react";
import { TargetScene } from "@/components/TargetScene";
import { SAMPLE_QUESTIONS } from "@/components/welcome/sampleQuestions";
import { scoreArrows } from "@/lib/arrows";
import { cn } from "@/lib/utils";

/**
 * Misses go to the upper left: the question card covers the lower half, and an
 * arrow leaning in from the right would lie across the bullseye like a hit.
 */
function visibleArrows(shots: boolean[]) {
  return scoreArrows(shots).map((a, i) => (shots[i] ? a : { ...a, x: Math.min(a.x, 400 - a.x), y: Math.min(a.y, 400 - a.y) }));
}

/**
 * The target and a real question under it. The target starts empty: every
 * arrow in it is an answer this visitor gave, right ones in the centre.
 */
export function FirstShot({ className }: { className?: string }) {
  const [shots, setShots] = useState<boolean[]>([]);
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState<string[]>([]);
  const heading = useRef<HTMLParagraphElement>(null);

  const finished = index >= SAMPLE_QUESTIONS.length;
  const question = SAMPLE_QUESTIONS[Math.min(index, SAMPLE_QUESTIONS.length - 1)];
  const solved = tried.includes(question.answer);
  const inCentre = shots.filter(Boolean).length;
  const misses = shots.length - inCentre;

  function choose(option: string) {
    setTried([...tried, option]);
    setShots([...shots, option === question.answer]);
  }

  function next() {
    setIndex(index + 1);
    setTried([]);
    // The button just pressed is gone, so hand the focus to the new question.
    requestAnimationFrame(() => heading.current?.focus());
  }

  return (
    <div className={cn("relative", className)}>
      <TargetScene
        arrows={visibleArrows(shots)}
        label={
          shots.length
            ? `A target with ${inCentre} of your ${shots.length} arrows in the centre`
            : "An empty target, waiting for your first arrow"
        }
        className="mx-auto block w-[min(22rem,84%)] lg:w-[min(26rem,88%)]"
      />
      <div className="relative -mt-16 rounded-2xl bg-(--color-card) p-5 text-(--color-foreground) sm:p-6 lg:-mt-20">
        {finished ? (
          <>
            <p ref={heading} tabIndex={-1} className="font-display text-2xl font-bold leading-snug outline-none">
              {misses === 0 ? "Five shots, five in the centre." : "Five in the centre, misses and all."}
            </p>
            <p className="mt-2 text-(--color-muted-foreground)">
              {misses === 0
                ? "A whole chapter works the same way, and it gets harder than this."
                : `You missed ${misses === 1 ? "once" : `${misses} times`} and got there anyway. That is how every chapter works here.`}
            </p>
            <Link
              to="/signup-individual"
              className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-semibold text-(--color-primary) underline-offset-4 hover:underline"
            >
              Practise your own chapters
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </>
        ) : (
          <>
            <p className="text-sm text-(--color-muted-foreground)">
              {index === 0 && shots.length === 0
                ? "Take a shot. No account needed."
                : `${question.subject}, question ${index + 1} of ${SAMPLE_QUESTIONS.length}`}
            </p>
            <p
              ref={heading}
              tabIndex={-1}
              id="first-shot-question"
              lang={question.lang}
              className="mt-1 font-display text-xl font-bold leading-snug outline-none"
            >
              {question.text}
            </p>
            <div role="group" aria-labelledby="first-shot-question" className="mt-4 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
              {question.options.map((option) => {
                const used = tried.includes(option);
                const right = used && option === question.answer;
                return (
                  <button
                    key={option}
                    type="button"
                    lang={question.lang}
                    disabled={used || solved}
                    onClick={() => choose(option)}
                    className={cn(
                      "flex min-h-12 items-center justify-between gap-2 rounded-lg border px-4 pt-0.5 text-left font-semibold transition-colors",
                      "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--color-ring)",
                      !used && !solved && "border-(--color-input) hover:border-(--color-primary) hover:bg-(--color-secondary)",
                      right && "border-(--color-success) bg-[color-mix(in_oklab,var(--color-success)_10%,white)] text-(--color-success)",
                      ((used && !right) || (solved && !right)) && "border-(--color-border) text-(--color-muted-foreground)",
                    )}
                  >
                    {option}
                    {right && <Check className="h-4 w-4 shrink-0" aria-label="Right" />}
                    {used && !right && <X className="h-4 w-4 shrink-0" aria-label="Not this one" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex min-h-12 items-center justify-between gap-4">
              <p aria-live="polite" lang={solved ? question.lang : undefined} className="text-[0.95rem] leading-snug text-(--color-muted-foreground)">
                {solved
                  ? question.why
                  : tried.length > 0
                    ? "Not yet. That one landed outside. Aim again."
                    : "Your answer lands on the target above."}
              </p>
              {solved && (
                <button
                  type="button"
                  onClick={next}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 font-semibold text-(--color-primary) underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-(--color-ring)"
                >
                  {index + 1 < SAMPLE_QUESTIONS.length ? "Next shot" : "See how you did"}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
