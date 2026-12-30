import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PracticeField } from "@/components/home/PracticeField";
import { ThisWeek } from "@/components/home/ThisWeek";
import type { OutcomePick } from "@/lib/progress";
import { usePracticeSummary } from "@/lib/queries";

interface Step {
  label: string;
  to: string;
}

/**
 * The top of the learner home page: the one thing to do next, with the archer
 * at practice, and the week beside it. Kept short so that a laptop also shows
 * what is waiting and the first subjects without scrolling.
 */
export function NextShot({
  firstName,
  loading,
  pick,
  hasChapters,
  hasVideo,
  quizHref,
  quizLabel,
}: {
  firstName: string;
  /** True while the mastery grid is still loading. */
  loading: boolean;
  pick: OutcomePick | null;
  /** False when the learner's syllabus has no chapters to roll up yet. */
  hasChapters: boolean;
  hasVideo: boolean;
  quizHref: string;
  quizLabel: string;
}) {
  const hello = firstName ? `Hi ${firstName}` : "Hi there";

  if (loading) {
    return (
      <Field hello={hello}>
        <div aria-busy="true" className="space-y-4">
          <Skeleton className="h-9 w-4/5" />
          <Skeleton className="h-12 w-44" />
        </div>
      </Field>
    );
  }

  if (!pick) {
    return (
      <Field hello={hello} title={hasChapters ? "Every target hit" : "Take your first shot"}>
        <p className="max-w-md text-(--color-muted-foreground)">
          {hasChapters
            ? "You have mastered everything here. A quick quiz keeps it fresh."
            : "Take one quiz and your next chapter shows up here."}
        </p>
        <Actions first={{ label: quizLabel, to: quizHref }} rest={[]} />
      </Field>
    );
  }

  const chapter = `/learn/chapters/${pick.chapter_id}`;
  const practise: Step = { label: "Practise", to: `/quick-quiz?chapter=${pick.chapter_id}` };
  const learn: Step[] = [
    ...(hasVideo ? [{ label: "Watch the lesson", to: `${chapter}?tab=videos` }] : []),
    { label: "Read the summary", to: `${chapter}?tab=summary` },
  ];
  // Someone who has tried this chapter already is best served by another go;
  // a fresh chapter starts with the lesson.
  const tried = pick.attempts > 0;
  const [first, ...rest] = tried
    ? [{ ...practise, label: "Practise it again" }, ...learn]
    : [...learn, practise];

  return (
    <Field
      hello={hello}
      lead={`Next up: ${pick.subject_name ? `${pick.subject_name}, ` : ""}chapter ${pick.chapter_number}`}
      title={pick.chapter_title}
    >
      <Actions first={first} rest={rest} />
    </Field>
  );
}

function Actions({ first, rest }: { first: Step; rest: Step[] }) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
      <Button asChild size="lg" variant="aim">
        <Link to={first.to}>{first.label}</Link>
      </Button>
      {rest.map((s) => (
        <Link
          key={s.to}
          to={s.to}
          className="rounded-md py-2.5 font-semibold text-(--color-primary) underline decoration-(--color-primary)/35 underline-offset-[6px] hover:decoration-(--color-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-ring)"
        >
          {s.label}
        </Link>
      ))}
    </div>
  );
}

function Field({ hello, lead, title, children }: { hello: string; lead?: string; title?: string; children: ReactNode }) {
  const days = usePracticeSummary().data?.practice_days_count_this_week ?? 0;
  return (
    <div>
      <h1 className="text-2xl font-bold">{hello}</h1>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Next up" className="relative isolate flex overflow-hidden rounded-3xl bg-[#e8f2fc]">
          <PracticeField
            days={days}
            className="absolute inset-y-0 right-0 -z-10 w-[23rem] mask-l-from-65% max-sm:hidden"
          />
          <div className="flex w-full flex-col justify-center p-6 sm:min-h-[15rem] sm:pr-[21rem] lg:p-7 lg:pr-[21rem]">
            {lead && <p className="text-(--color-muted-foreground)">{lead}</p>}
            {title && (
              <h2 className="mt-1 font-display text-[1.75rem] font-extrabold leading-[1.2] [overflow-wrap:anywhere] xl:text-[2rem]">
                {title}
              </h2>
            )}
            {children}
          </div>
        </section>
        <ThisWeek />
      </div>
    </div>
  );
}
