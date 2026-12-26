import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TargetScene } from "@/components/TargetScene";
import { clusterArrows } from "@/lib/arrows";
import type { OutcomePick } from "@/lib/progress";
import { usePracticeSummary } from "@/lib/queries";

interface Step {
  label: string;
  to: string;
}

/**
 * The top of the learner home page: the one thing to do next, on the field,
 * beside a target holding one arrow for every day practised this week.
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
  const hello = firstName ? `Hi ${firstName}.` : "Hi there.";

  if (loading) {
    return (
      <Field lead={hello}>
        <div aria-busy="true" className="space-y-4">
          <Skeleton className="h-12 w-4/5 bg-white/20" />
          <Skeleton className="h-12 w-48 bg-white/20" />
        </div>
      </Field>
    );
  }

  if (!pick) {
    return (
      <Field lead={hello} title={hasChapters ? "Every target hit" : "Take your first shot"}>
        <p className="max-w-md text-lg text-white/85">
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
      lead={`${hello} Next up is ${pick.subject_name ? `${pick.subject_name}, ` : ""}chapter ${pick.chapter_number}.`}
      title={pick.chapter_title}
    >
      <Actions first={first} rest={rest} />
    </Field>
  );
}

function Actions({ first, rest }: { first: Step; rest: Step[] }) {
  return (
    <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
      <Button asChild size="xl" variant="aim">
        <Link to={first.to}>{first.label}</Link>
      </Button>
      {rest.map((s) => (
        <Link
          key={s.to}
          to={s.to}
          className="rounded-md py-2 font-semibold text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {s.label}
        </Link>
      ))}
    </div>
  );
}

function Field({ lead, title, children }: { lead: string; title?: string; children: ReactNode }) {
  const { data } = usePracticeSummary();
  const days = data?.practice_days_count_this_week ?? 0;
  const goal = data?.target_days ?? 0;
  const week = !data
    ? null
    : data.weekly_goal_met
      ? `Weekly goal hit: ${days} practice days, ${days} arrows.`
      : days === 0
        ? `No arrows yet this week. Practise on ${goal} days to reach your goal.`
        : `${days} of ${goal} practice days this week, one arrow for each.`;

  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-(--color-field) text-white">
      <TargetScene
        arrows={clusterArrows(days)}
        className="absolute -right-28 -top-24 -z-10 w-72 opacity-30 sm:-right-20 sm:top-1/2 sm:w-[25rem] sm:-translate-y-1/2 sm:opacity-100 lg:-right-12 lg:w-[30rem]"
      />
      <div className="flex min-h-[21rem] flex-col justify-between gap-10 p-6 sm:max-w-[58%] sm:p-9 lg:min-h-[24rem] lg:p-11">
        <div>
          <p className="text-lg text-white/85">{lead}</p>
          {title && (
            <h1 className="mt-2 mb-4 font-display text-[clamp(2.1rem,4.6vw,3.6rem)] font-extrabold leading-[1.15] [overflow-wrap:anywhere]">
              {title}
            </h1>
          )}
          {children}
        </div>
        {week && <p className="text-[0.95rem] text-white/85">{week}</p>}
      </div>
    </section>
  );
}
