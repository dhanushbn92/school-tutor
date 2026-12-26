import { Link } from "react-router-dom";
import { Target } from "@/components/Target";
import { goalShares, type SubjectRollup } from "@/lib/progress";
import { subjectTheme, subjectVar } from "@/lib/subjectTheme";

/** Every subject with its target and the chapter to carry on with. */
export function SubjectRows({ subjects }: { subjects: SubjectRollup[] }) {
  if (subjects.length === 0) return null;
  return (
    <section aria-labelledby="home-subjects">
      <h2 id="home-subjects" className="text-2xl font-bold">
        Your subjects
      </h2>
      <p className="mt-1 text-(--color-muted-foreground)">
        Rings fill as you master a subject. The centre lights up when you get there.
      </p>
      <ul className="mt-5 grid gap-x-10 md:grid-cols-2">
        {subjects.map((s) => {
          const shares = goalShares(s.chapters);
          return (
            <li key={s.key} className="border-t border-(--color-border)">
              <Link
                to={
                  s.current
                    ? `/learn/chapters/${s.current.chapter_id}`
                    : s.subject_id !== null
                      ? `/learn/subjects/${s.subject_id}`
                      : "/learn"
                }
                className="group flex items-center gap-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-ring)"
              >
                <Target
                  mastered={shares.mastered}
                  tried={shares.tried}
                  color={subjectVar(subjectTheme(s.subject_name))}
                  size={60}
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-snug group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
                    {s.subject_name}
                  </span>
                  <span className="block truncate text-[0.95rem] text-(--color-muted-foreground)">
                    {s.current
                      ? `Chapter ${s.current.chapter_number}: ${s.current.chapter_title}`
                      : "Everything mastered"}
                  </span>
                </span>
                <span className="shrink-0 text-right text-sm tabular-nums text-(--color-muted-foreground)">
                  <b className="font-semibold text-(--color-foreground)">{s.outcomes_mastered}</b> of{" "}
                  {s.outcomes_total} goals
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
