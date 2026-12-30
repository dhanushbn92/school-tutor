import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Target } from "@/components/Target";
import { goalShares, type SubjectRollup } from "@/lib/progress";
import { subjectTheme, subjectVar } from "@/lib/subjectTheme";

/** Every subject with its target and the chapter to carry on with. */
export function SubjectRows({ subjects }: { subjects: SubjectRollup[] }) {
  if (subjects.length === 0) return null;
  return (
    <section aria-labelledby="home-subjects">
      <h2 id="home-subjects" className="text-xl font-bold">
        Your subjects
      </h2>
      <p className="mt-1 text-(--color-muted-foreground)">
        Rings fill as you master a subject. The centre lights up when you get there.
      </p>
      <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((s) => {
          const shares = goalShares(s.chapters);
          const color = subjectVar(subjectTheme(s.subject_name));
          return (
            <li key={s.key}>
              <Link
                to={
                  s.current
                    ? `/learn/chapters/${s.current.chapter_id}`
                    : s.subject_id !== null
                      ? `/learn/subjects/${s.subject_id}`
                      : "/learn"
                }
                style={{ "--tile": color } as CSSProperties}
                className="group flex h-full items-center gap-4 rounded-2xl bg-[color-mix(in_oklab,var(--tile)_8%,white)] p-4 transition-colors hover:bg-[color-mix(in_oklab,var(--tile)_15%,white)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-ring)"
              >
                <Target
                  mastered={shares.mastered}
                  tried={shares.tried}
                  color={color}
                  size={64}
                  className="rounded-full bg-white"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-snug text-(--tile)">
                    {s.subject_name}
                  </span>
                  <span className="block truncate text-[0.95rem]">
                    {s.current
                      ? `Chapter ${s.current.chapter_number}: ${s.current.chapter_title}`
                      : "Everything mastered"}
                  </span>
                  <span className="block text-sm tabular-nums text-(--color-muted-foreground)">
                    {s.outcomes_mastered} of {s.outcomes_total} goals mastered
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
