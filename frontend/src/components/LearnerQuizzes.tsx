import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { SubjectMark } from "@/components/SubjectCover";
import { Button } from "@/components/ui/button";
import type { useMySubmissions } from "@/lib/queries";
import { subjectTheme, subjectVar } from "@/lib/subjectTheme";
import type { Assessment } from "@/lib/types";
import { formatDate, quizTitle } from "@/lib/utils";

type SubmissionRow = NonNullable<ReturnType<typeof useMySubmissions>["data"]>[number];

const DONE_SHOWN = 8;

/** A learner's quizzes: the ones waiting first, then the ones handed in. */
export function LearnerQuizzes({
  quizzes,
  submissionByAssessment,
  subjectNames,
  userId,
}: {
  quizzes: Assessment[];
  submissionByAssessment: Map<number, SubmissionRow>;
  subjectNames: Map<number, string>;
  userId: number | undefined;
}) {
  const [showAll, setShowAll] = useState(false);
  const waiting = quizzes.filter((a) => a.status === "PUBLISHED" && !submissionByAssessment.has(a.id));
  const done = quizzes.filter((a) => submissionByAssessment.has(a.id));

  const row = (a: Assessment) => {
    const name = subjectNames.get(a.subject_id) ?? "";
    const sub = submissionByAssessment.get(a.id);
    const by = a.created_by_id === userId ? "You started this one" : "From your teacher";
    const count = a.questions?.length ?? 0;
    return (
      <li key={a.id} className="border-t border-(--color-border)">
        <Link
          to={`/assessments/${a.id}/take`}
          className="group flex items-center gap-4 py-4 focus-visible:outline-2 focus-visible:outline-(--color-ring)"
        >
          <span
            className="grid h-14 w-14 shrink-0 place-items-center rounded-xl text-white"
            style={{ background: subjectVar(subjectTheme(name)) }}
          >
            <SubjectMark name={name} className="text-2xl" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-semibold leading-snug [overflow-wrap:anywhere] group-hover:underline group-hover:underline-offset-4">
              {quizTitle(a.title)}
            </span>
            <span className="block text-[0.95rem] text-(--color-muted-foreground)">
              {sub
                ? `${name}, ${formatDate(sub.submitted_at)}`
                : `${name}, ${count} ${count === 1 ? "question" : "questions"}. ${by}.`}
            </span>
          </span>
          {sub ? (
            <span className="shrink-0 font-semibold tabular-nums">
              {sub.status === "EVALUATED" ? `${sub.total_awarded ?? 0} of ${sub.max_marks}` : "Handed in"}
            </span>
          ) : null}
          <ChevronRight className="h-5 w-5 shrink-0 text-(--color-muted-foreground)" aria-hidden />
        </Link>
      </li>
    );
  };

  return (
    <div className="space-y-12">
      {waiting.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl font-bold">Waiting for you</h2>
          <ul>{waiting.map(row)}</ul>
        </section>
      )}
      {done.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl font-bold">Done</h2>
          <ul>{(showAll ? done : done.slice(0, DONE_SHOWN)).map(row)}</ul>
          {!showAll && done.length > DONE_SHOWN && (
            <Button variant="secondary" size="lg" className="mt-4" onClick={() => setShowAll(true)}>
              Show all {done.length}
            </Button>
          )}
        </section>
      )}
    </div>
  );
}
