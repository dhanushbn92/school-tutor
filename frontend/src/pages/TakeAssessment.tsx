import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Clock, Eye, Loader2, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { formatClock, useQuizTimer } from "@/lib/useQuizTimer";
import { TargetScene } from "@/components/TargetScene";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Empty } from "@/components/ui/empty";
import { humanError } from "@/lib/api";
import {
  useAssessment,
  useMySubmissions,
  useQuestionsByIds,
  useSubjects,
  useSubmission,
  useSubmitAssessment,
} from "@/lib/queries";
import type {
  CognitiveBucket,
  Question,
  QuestionType,
  Submission,
  SubmissionAnswer,
} from "@/lib/types";
import { BLOOM_TO_BUCKET, BUCKET_LABEL, QUESTION_ASK } from "@/lib/types";
import { cn, formatMarks, quizTitle } from "@/lib/utils";
import { RichExplanationView } from "@/components/RichExplanation";
import { DevanagariInput } from "@/components/DevanagariInput";
import { TellMeMore } from "@/components/TellMeMore";
import { ReadAloudButton } from "@/components/ReadAloudButton";
import { scoreArrows } from "@/lib/arrows";
import { useMascot } from "@/lib/mascotContext";

const BUCKET_ORDER: CognitiveBucket[] = ["FACTUAL", "UNDERSTANDING", "APPLICATION"];

// Subjective question types are not auto-graded — the student self-evaluates
// against the answer key shown in the results view. AI grading will replace
// this stub later (the previous keyword-rubric grader was retired because
// rule-based scoring of free text was unreliable).
const SUBJECTIVE_TYPES: ReadonlySet<QuestionType> = new Set<QuestionType>([
  "SHORT_ANSWER",
  "LONG_ANSWER",
  "CASE_BASED",
]);

function isSubjectiveType(t: QuestionType | undefined): boolean {
  return t !== undefined && SUBJECTIVE_TYPES.has(t);
}

export function TakeAssessmentPage() {
  const { assessmentId } = useParams();
  // Keyed by assessment so answers and a submission never carry over from the
  // previous one when the route param changes.
  return <TakeAssessment key={assessmentId} />;
}

function TakeAssessment() {
  const { assessmentId } = useParams();
  const aid = assessmentId ? Number(assessmentId) : undefined;
  const assessmentQ = useAssessment(aid);

  // Offer the in-app Devanagari typing aid only for scripts that need it
  // (Sanskrit / Hindi), so English-medium quizzes stay uncluttered. Subjects
  // are cached across the app, so this lookup is cheap.
  const subjectsQ = useSubjects(undefined, { fetchAllWhenUndefined: true });
  const allowDevanagari = useMemo(() => {
    const name =
      subjectsQ.data?.find((s) => s.id === assessmentQ.data?.subject_id)?.name ?? "";
    return /sanskrit|hindi/i.test(name);
  }, [subjectsQ.data, assessmentQ.data?.subject_id]);

  const questionIds = useMemo(
    () =>
      [...(assessmentQ.data?.questions ?? [])]
        .sort((a, b) => a.order - b.order)
        .map((aq) => aq.question_id),
    [assessmentQ.data?.questions],
  );
  const questionsQ = useQuestionsByIds(questionIds);

  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [step, setStep] = useState(0);
  const submitMut = useSubmitAssessment();
  const [submitted, setSubmission] = useState<Submission | null>(null);
  const mascot = useMascot();

  // If the learner already has a submission for this assessment, load it so
  // we render the results view immediately (no re-take attempt).
  const mySubsQ = useMySubmissions();
  const existingSubId = mySubsQ.data?.find((s) => s.assessment_id === aid)?.id;
  const existingSubQ = useSubmission(existingSubId);

  // Once both the existing submission AND every question has loaded, drop
  // into the results view. Gating on `questionsQ.data` avoids a flash of
  // half-rendered ResultCards (no correct answer, no rich explanation)
  // while questions are still in flight. A submission made in this visit wins.
  const submission: Submission | null =
    submitted ??
    (existingSubQ.data && questionsQ.data && questionsQ.data.length > 0
      ? existingSubQ.data
      : null);

  // Hooks MUST live above the conditional returns below — moving them
  // down breaks Rules of Hooks (number of hooks differs across renders).
  const questionsById = useMemo(
    () => new Map((questionsQ.data ?? []).map((q) => [q.id, q])),
    [questionsQ.data],
  );

  // Time-bound assessment? duration comes from either the server
  // (assessment.duration_minutes — teacher-assigned quizzes set this
  // at creation) or, as a fallback, from a localStorage entry the
  // QuickQuiz form wrote on creation (for self-started quizzes where
  // the backend dropped the field). Whichever produces a positive
  // value drives the timer.
  const localFallback = (() => {
    if (aid === undefined || typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(`dhananjaya:quiz-duration:${aid}`);
      const n = raw == null ? NaN : Number(raw);
      return Number.isFinite(n) && n > 0 ? n : null;
    } catch {
      return null;
    }
  })();
  const effectiveDuration =
    assessmentQ.data?.duration_minutes ?? localFallback ?? null;
  // isTimed says "we have a countdown deadline"; the elapsed-time
  // display is shown for both timed AND untimed attempts so every
  // learner sees a working clock at the top of the page. The timer
  // runs as long as the quiz is being taken (no submission yet)
  // and an assessment has loaded — totalSeconds will be 0 on
  // untimed attempts, which the banner detects to switch from
  // countdown mode to elapsed-time mode.
  const isTimed = effectiveDuration !== null && submission === null;
  const timerEnabled = assessmentQ.data !== undefined && submission === null;
  const {
    secondsLeft,
    totalSeconds,
    elapsedSeconds,
    clear: clearTimer,
  } = useQuizTimer({
    assessmentId: aid,
    durationMinutes: effectiveDuration,
    enabled: timerEnabled,
  });

  // Auto-submit guard — fire at most once per page lifetime. Without
  // this, a transient failure on the auto-submit could re-fire the
  // effect every tick.
  const autoSubmitFiredRef = useRef(false);

  // handleSubmit is declared as a function declaration (hoisted) so the
  // auto-submit useEffect below can reference it even though it lives
  // earlier in source order. Function declarations are hoisted; const
  // arrow functions are not — keeping this as a declaration is
  // deliberate.
  async function handleSubmit(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!assessmentQ.data) return;
    const stringified: Record<string, string> = {};
    for (const [k, v] of Object.entries(answers)) {
      if (v && v.trim()) stringified[k] = v;
    }
    try {
      const sub = await submitMut.mutateAsync({
        assessment_id: assessmentQ.data.id,
        answers: stringified,
      });
      setSubmission(sub);
      // Mascot reaction on submission, matched to how it went: celebrating for
      // a perfect score, happy for a good one, encouraging otherwise (a zero
      // should never be congratulated). Subjective-only quizzes have no score yet.
      const score = sub.total_awarded;
      const max = sub.max_marks;
      const ratio = score !== null && max > 0 ? score / max : null;
      if (ratio === null) {
        mascot.reactWith("FIRES", {
          message: "Submitted! Review your answers below.",
          autoResetMs: 6000,
        });
      } else if (ratio >= 1) {
        mascot.reactWith("VICTORY", {
          message: "Perfect score! Every mark earned.",
          icon: "trophy",
          autoResetMs: 6000,
        });
      } else if (ratio >= 0.6) {
        mascot.reactWith("FIRES", {
          message: `Great job! You scored ${score}/${max}.`,
          icon: "trophy",
          autoResetMs: 6000,
        });
      } else {
        mascot.reactWith("RESTRING", {
          message: `You scored ${score}/${max}. Check the answers below, then try again. You can do it!`,
          autoResetMs: 8000,
        });
      }
      // Clear the persisted start time so a future re-open doesn't race
      // a fresh countdown against the existing submission.
      clearTimer();
    } catch (err) {
      toast.error(humanError(err));
    }
  }

  // Stage 5 — mascot mood follows quiz progress. Set DRAWN while the
  // learner is mid-quiz. The submit handler itself transitions to
  // FIRES / VICTORY; this effect intentionally skips that case so a
  // dep-change-driven cleanup can't stomp on the celebration mood.
  useEffect(() => {
    if (assessmentQ.data && !submission && !submitMut.isPending) {
      mascot.reactWith("DRAWN", { message: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessmentQ.data, submission, submitMut.isPending]);

  // Unmount-only cleanup. Splitting this from the mood-setting effect
  // matters: if the cleanup lived in the effect above, every
  // dependency change would reset the mascot — including the
  // submission-just-landed render, which would erase the FIRES /
  // VICTORY mood that handleSubmit just set.
  useEffect(() => {
    return () => {
      mascot.reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-submit when the timer hits zero. Runs only if (a) the quiz is
  // time-bound, (b) it hasn't fired yet, (c) the user hasn't already
  // submitted, and (d) the submit mutation isn't already in flight.
  // The toast warns the learner so the submission doesn't feel sudden.
  useEffect(() => {
    if (!isTimed) return;
    if (autoSubmitFiredRef.current) return;
    if (submission) return;
    if (submitMut.isPending) return;
    if (secondsLeft > 0) return;
    autoSubmitFiredRef.current = true;
    toast.warning("Time's up — submitting your answers now.");
    // Intentional setState-in-effect: this effect is the bridge
    // between the timer (external state) and the submission. Calling
    // handleSubmit (which mutates state) is the whole point. The ref
    // guards against repeated firing.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void handleSubmit();
    // We omit handleSubmit / submission / submitMut.isPending from
    // the deps array because re-running on those changes would either
    // no-op (ref guard) or cause a double submit we explicitly want
    // to avoid.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, isTimed]);

  // The existing-submission auto-resume flow needs both questions and
  // the submission detail. Show "Loading your results…" while those
  // finish so the user doesn't see the take form flash before the
  // results view.
  const resumingExisting = existingSubId !== undefined && submission === null;
  if (
    assessmentQ.isLoading ||
    questionsQ.isLoading ||
    (resumingExisting && (existingSubQ.isLoading || mySubsQ.isLoading))
  ) {
    return (
      <div className="flex items-center gap-2 text-sm text-(--color-muted-foreground)">
        <Loader2 className="h-4 w-4 animate-spin" />
        {resumingExisting ? "Loading your results…" : "Loading the quiz…"}
      </div>
    );
  }
  if (!assessmentQ.data || !questionsQ.data) {
    return (
      <Empty
        title="Quiz not found"
        action={
          <Button asChild variant="outline">
            <Link to="/assessments">
              <ArrowLeft className="h-4 w-4" /> Back to assessments
            </Link>
          </Button>
        }
      />
    );
  }

  const a = assessmentQ.data;
  const title = quizTitle(a.title);

  // Results view (after submit)
  if (submission) {
    // Split answers by who grades them. Objective questions are auto-scored
    // and contribute to the displayed score; subjective ones are left for
    // student self-evaluation against the answer key.
    const objectiveAnswers = submission.answers.filter(
      (sa) => sa.marks_awarded !== null,
    );
    const subjectiveAnswers = submission.answers.filter(
      (sa) => sa.marks_awarded === null,
    );
    const objectiveAwarded = objectiveAnswers.reduce(
      (sum, sa) => sum + (sa.marks_awarded ?? 0),
      0,
    );
    const objectiveMax = objectiveAnswers.reduce(
      (sum, sa) => sum + sa.max_marks,
      0,
    );
    const right = objectiveAnswers.map(
      (sa) => sa.marks_awarded !== null && sa.max_marks > 0 && sa.marks_awarded >= sa.max_marks,
    );
    const hits = right.filter(Boolean).length;
    const chapterId = questionsQ.data[0]?.chapter_id;
    return (
      <div>
        <section className="relative isolate overflow-hidden rounded-3xl bg-(--color-field) text-white">
          <TargetScene
            arrows={scoreArrows(right)}
            label={`${hits} of ${right.length} arrows in the centre`}
            className="mx-auto -mb-4 mt-6 w-64 sm:absolute sm:-right-10 sm:top-1/2 sm:m-0 sm:w-[23rem] sm:-translate-y-1/2 lg:right-8 lg:w-[25rem]"
          />
          <div className="flex min-h-[20rem] flex-col justify-center p-6 sm:max-w-[56%] sm:p-9 lg:min-h-[28rem] lg:p-11">
            <p className="text-lg text-white/85">{title}</p>
            <h1 className="mt-2 font-display text-[clamp(2.1rem,4.6vw,3.6rem)] font-extrabold leading-[1.12]">
              {right.length > 0 ? `${hits} of ${right.length} on target` : "Handed in"}
            </h1>
            <p className="mt-3 max-w-md text-lg text-white/85">
              {resultLine(hits, right.length, objectiveAwarded, objectiveMax)}
              {subjectiveAnswers.length > 0 &&
                ` ${subjectiveAnswers.length} written ${subjectiveAnswers.length === 1 ? "answer is" : "answers are"} yours to check against the model answer below.`}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button asChild size="xl" variant="aim">
                <Link to={chapterId ? `/quick-quiz?chapter=${chapterId}` : "/quick-quiz"}>Shoot again</Link>
              </Button>
              {hits < right.length && (
                <Link to="/me/mistakes" className={FIELD_LINK}>
                  Fix your mistakes
                </Link>
              )}
              <Link to="/" className={FIELD_LINK}>
                Home
              </Link>
            </div>
          </div>
        </section>

        <div className="mt-10">
          <BucketBreakdown answers={submission.answers} questionsById={questionsById} />
        </div>

        <h2 className="mt-12 text-2xl font-bold">Your answers</h2>
        <ol className="mt-3">
          {submission.answers.map((sa, i) => (
            <ResultItem key={sa.id} index={i + 1} q={questionsById.get(sa.question_id)} sa={sa} />
          ))}
        </ol>
      </div>
    );
  }

  // Take-quiz view
  //
  // Timer styling buckets — the banner gets progressively more urgent
  // as the deadline approaches. The thresholds are proportional to
  // the full duration rather than absolute seconds so a 5-minute quiz
  // and a 90-minute quiz both have a sensible warning band.
  const fractionLeft = totalSeconds > 0 ? secondsLeft / totalSeconds : 1;
  const timerIntent: "ok" | "warning" | "critical" =
    !isTimed
      ? "ok"
      : fractionLeft <= 0.1 || secondsLeft <= 30
        ? "critical"
        : fractionLeft <= 0.33
          ? "warning"
          : "ok";

  const total = questionIds.length;
  const current = Math.min(step, Math.max(0, total - 1));
  const qid = questionIds[current];
  const question = questionsById.get(qid);
  const isAnswered = (id: number) => Boolean(answers[id]?.trim());
  const unanswered = questionIds.filter((id) => !isAnswered(id)).length;
  const isLast = current === total - 1;

  return (
    // Covers the menu and the learning buddy, so there is only the question.
    <div className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-(--color-background)">
      <header className="sticky top-0 z-10 bg-(--color-background)">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-4 pt-4">
          <Link
            to="/assessments"
            aria-label="Leave the quiz"
            title="Leave the quiz"
            className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-(--color-muted-foreground) hover:bg-(--color-muted) hover:text-(--color-foreground) focus-visible:outline-2 focus-visible:outline-(--color-ring)"
          >
            <X className="h-6 w-6" aria-hidden />
          </Link>
          <p className="min-w-0 flex-1 truncate font-semibold">{title}</p>
          <span
            role="timer"
            aria-label={isTimed ? "Time left" : "Time taken"}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-3 pb-1.5 pt-2 font-semibold tabular-nums",
              timerIntent === "ok" && "text-(--color-muted-foreground)",
              timerIntent === "warning" && "bg-(--color-warning) text-white",
              timerIntent === "critical" && "bg-(--color-destructive) text-white",
            )}
          >
            <Clock className="h-4 w-4" aria-hidden />
            {isTimed ? formatClock(secondsLeft) : formatClock(elapsedSeconds)}
          </span>
        </div>
        <nav aria-label="Questions" className="mx-auto flex max-w-3xl gap-1.5 px-4 pb-3 pt-3">
          {questionIds.map((id, i) => (
            <button
              key={id}
              type="button"
              onClick={() => setStep(i)}
              aria-current={i === current ? "step" : undefined}
              aria-label={`Question ${i + 1}${isAnswered(id) ? ", answered" : ""}`}
              className="group flex h-6 flex-1 items-center rounded focus-visible:outline-2 focus-visible:outline-(--color-ring)"
            >
              <span
                className={cn(
                  "w-full rounded-full transition-all",
                  i === current ? "h-3" : "h-2 group-hover:h-3",
                  isAnswered(id)
                    ? "bg-(--color-primary)"
                    : i === current
                      ? "bg-(--color-azure)"
                      : "bg-(--color-border)",
                )}
              />
            </button>
          ))}
        </nav>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!isLast) setStep(current + 1);
          else void handleSubmit();
        }}
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4"
      >
        <div key={qid} className="flex-1 pb-10 pt-6 md:pt-12">
          {question ? (
            <QuestionInput
              index={current + 1}
              total={total}
              question={question}
              value={answers[qid] ?? ""}
              allowDevanagari={allowDevanagari}
              onChange={(v) => setAnswers((prev) => ({ ...prev, [qid]: v }))}
            />
          ) : (
            <p className="text-(--color-muted-foreground)">
              This question could not be loaded. Carry on with the next one.
            </p>
          )}
        </div>

        <footer className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-(--color-border) bg-(--color-background) py-4">
          <Button
            type="button"
            size="lg"
            variant="ghost"
            onClick={() => setStep(current - 1)}
            disabled={current === 0}
          >
            Back
          </Button>
          <p className="min-w-0 flex-1 text-right text-[0.95rem] text-(--color-muted-foreground)" aria-live="polite">
            {isLast &&
              (unanswered === 0
                ? "All answered."
                : `${unanswered} not answered yet.`)}
          </p>
          <Button
            type="submit"
            size="lg"
            variant={isLast ? "aim" : "default"}
            disabled={submitMut.isPending}
            className="min-w-32"
          >
            {submitMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isLast ? "Hand in" : "Next"}
          </Button>
        </footer>
      </form>
    </div>
  );
}

const FIELD_LINK =
  "rounded-md py-2 font-semibold text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

/** One honest line under the score. */
function resultLine(hits: number, shots: number, awarded: number, max: number): string {
  if (shots === 0) return "";
  const marks = `That is ${awarded} of ${max} marks.`;
  if (hits === shots) return `Every arrow in the centre. ${marks}`;
  if (hits / shots >= 0.6) return `Good shooting. ${marks}`;
  return `${marks} Read the answers below, then take another shot.`;
}

function QuestionInput({
  index,
  total,
  question,
  value,
  allowDevanagari,
  onChange,
}: {
  index: number;
  total: number;
  question: Question;
  value: string;
  allowDevanagari: boolean;
  onChange: (v: string) => void;
}) {
  const choices = question.options?.choices ?? [];
  const pickable = (question.type === "MCQ" || question.type === "TRUE_FALSE") && choices.length > 0;
  const long = question.type === "LONG_ANSWER" || question.type === "CASE_BASED";
  const fieldId = `q-${question.id}`;

  // A to D or 1 to 4 picks an option without reaching for the mouse.
  useEffect(() => {
    if (!pickable) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const i = /^[1-9]$/.test(e.key)
        ? Number(e.key) - 1
        : e.key.length === 1
          ? e.key.toLowerCase().charCodeAt(0) - 97
          : -1;
      if (i >= 0 && i < choices.length) onChange(choices[i]);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return (
    <div>
      <p className="text-(--color-muted-foreground)">
        Question {index} of {total}. {QUESTION_ASK[question.type]}, {question.marks}{" "}
        {question.marks === 1 ? "mark" : "marks"}.
      </p>
      <h1
        id={`${fieldId}-text`}
        className={cn(
          "mt-3 whitespace-pre-line font-display font-bold [text-wrap:pretty]",
          question.text.length > 220 ? "text-lg leading-relaxed" : "text-2xl leading-snug md:text-[1.75rem]",
        )}
      >
        {question.text}
      </h1>

      <div className="mt-8">
        {pickable ? (
          <div role="radiogroup" aria-labelledby={`${fieldId}-text`} className="grid gap-3">
            {choices.map((choice, i) => (
              <label
                key={choice}
                className="flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border-2 border-(--color-border) px-4 py-3 text-lg leading-snug transition-colors hover:border-(--color-input) hover:bg-(--color-muted) has-checked:border-(--color-primary) has-checked:bg-(--color-secondary) has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--color-ring)"
              >
                <input
                  type="radio"
                  name={fieldId}
                  value={choice}
                  checked={value === choice}
                  onChange={(e) => onChange(e.target.value)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-(--color-input) pt-0.5 text-base font-bold text-(--color-muted-foreground) peer-checked:border-(--color-primary) peer-checked:bg-(--color-primary) peer-checked:text-white"
                >
                  {String.fromCharCode(65 + i)}
                </span>
                {choice}
              </label>
            ))}
          </div>
        ) : (
          <>
            <Label htmlFor={fieldId} className="sr-only">
              Your answer
            </Label>
            {question.type === "FILL_BLANK" ? (
              allowDevanagari ? (
                <DevanagariInput id={fieldId} value={value} onChange={onChange} placeholder="Type your answer" />
              ) : (
                <Input
                  id={fieldId}
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  placeholder="Type your answer"
                  autoComplete="off"
                  className="h-14 rounded-2xl border-2 px-5 pt-2 text-lg shadow-none"
                />
              )
            ) : allowDevanagari ? (
              <DevanagariInput
                as="textarea"
                value={value}
                onChange={onChange}
                rows={long ? 9 : 5}
                placeholder="Type your answer"
              />
            ) : (
              <textarea
                id={fieldId}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                rows={long ? 9 : 5}
                placeholder="Type your answer"
                className="block w-full rounded-2xl border-2 border-(--color-input) bg-transparent px-5 py-4 text-lg leading-relaxed placeholder:text-(--color-muted-foreground) focus-visible:border-(--color-primary) focus-visible:outline-none"
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ResultItem({ index, q, sa }: { index: number; q: Question | undefined; sa: SubmissionAnswer }) {
  const subjective = isSubjectiveType(q?.type);
  // Written answers are not marked by the platform, so they carry no verdict:
  // the learner compares theirs with the model answer.
  const marks = subjective ? null : sa.marks_awarded;
  const verdict =
    marks === null ? "check" : marks >= sa.max_marks ? "right" : marks > 0 ? "part" : "notyet";
  const V = VERDICTS[verdict];

  return (
    <li className="border-t border-(--color-border) py-7">
      <div className="flex items-start gap-4">
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", V.badge)}>
          <V.icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-5">
          <div>
            <p className="text-[0.95rem] text-(--color-muted-foreground)">
              Question {index}. <b className={cn("font-semibold", V.text)}>{V.label}</b>
              {marks !== null
                ? `, ${formatMarks(marks, sa.max_marks)}`
                : `, worth ${sa.max_marks} ${sa.max_marks === 1 ? "mark" : "marks"}`}
            </p>
            <h3 className="mt-1 whitespace-pre-line text-xl font-bold leading-snug [text-wrap:pretty]">
              {q?.text ?? `Question #${sa.question_id}`}
              {q?.text && (
                <span className="ml-2 inline-flex align-middle">
                  <ReadAloudButton text={q.text} label="Read the question" />
                </span>
              )}
            </h3>
          </div>

          <dl className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-[0.95rem] text-(--color-muted-foreground)">Your answer</dt>
              <dd className={cn("mt-0.5 whitespace-pre-wrap text-lg font-semibold leading-snug", V.text)}>
                {sa.answer_text || "Left blank"}
              </dd>
            </div>
            {q && verdict !== "right" && (
              <div>
                <dt className="flex items-center gap-2 text-[0.95rem] text-(--color-muted-foreground)">
                  {subjective ? "Model answer" : "Right answer"}
                  <ReadAloudButton
                    text={q.correct_answer + (q.explanation ? `. ${q.explanation}` : "")}
                    label="Read the answer"
                  />
                </dt>
                <dd
                  className={cn(
                    "mt-0.5 whitespace-pre-wrap leading-snug",
                    subjective ? "leading-relaxed" : "text-lg font-semibold text-(--color-success)",
                  )}
                >
                  {q.correct_answer}
                </dd>
              </div>
            )}
          </dl>

          {q?.explanation && (
            <p className="max-w-[68ch] rounded-2xl bg-(--color-muted) px-5 py-4 leading-relaxed">
              {q.explanation}
            </p>
          )}
          {q?.explanation_rich && <RichExplanationView data={q.explanation_rich} />}
          {q && <TellMeMore questionId={q.id} />}
          {sa.teacher_remark && (
            <p className="rounded-2xl border-2 border-(--color-warning) px-5 py-4">
              <b className="font-semibold">Your teacher says: </b>
              {sa.teacher_remark}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

const VERDICTS = {
  right: { label: "Right", icon: Check, badge: "bg-(--color-success) text-white", text: "text-(--color-success)" },
  part: { label: "Partly right", icon: Check, badge: "bg-(--color-warning) text-white", text: "text-(--color-warning)" },
  // Worded and coloured to say "keep going", not "you failed".
  notyet: { label: "Not yet", icon: RotateCcw, badge: "bg-(--color-warning) text-white", text: "text-(--color-warning)" },
  check: { label: "Check it yourself", icon: Eye, badge: "bg-(--color-secondary) text-(--color-secondary-foreground)", text: "" },
} as const;

function BucketBreakdown({
  answers,
  questionsById,
}: {
  answers: SubmissionAnswer[];
  questionsById: Map<number, Question>;
}) {
  // For each bucket, `awarded`/`max` reflect only auto-graded objective
  // questions — including subjective max marks in the denominator would
  // understate the student's auto-scored performance. Subjective questions
  // are surfaced separately via `selfReview`.
  const buckets: Record<
    CognitiveBucket,
    { awarded: number; max: number; count: number; selfReview: number }
  > = {
    FACTUAL: { awarded: 0, max: 0, count: 0, selfReview: 0 },
    UNDERSTANDING: { awarded: 0, max: 0, count: 0, selfReview: 0 },
    APPLICATION: { awarded: 0, max: 0, count: 0, selfReview: 0 },
  };
  for (const a of answers) {
    const q = questionsById.get(a.question_id);
    if (!q) continue;
    const b = BLOOM_TO_BUCKET[q.cognitive_level];
    buckets[b].count += 1;
    if (a.marks_awarded === null) {
      // Subjective — left for self-review, not counted against the bucket %.
      buckets[b].selfReview += 1;
    } else {
      buckets[b].awarded += a.marks_awarded;
      buckets[b].max += a.max_marks;
    }
  }
  const anyData = BUCKET_ORDER.some((b) => buckets[b].count > 0);
  if (!anyData) return null;
  return (
    <section>
      <h2 className="text-2xl font-bold">How you think</h2>
      <dl className="mt-4 grid gap-x-10 gap-y-5 sm:grid-cols-3">
        {BUCKET_ORDER.filter((b) => buckets[b].count > 0).map((b) => {
          const stats = buckets[b];
          const share = stats.max > 0 ? stats.awarded / stats.max : 0;
          return (
            <div key={b}>
              <dt className="font-semibold">{BUCKET_LABEL[b]}</dt>
              <dd>
                <span className="mt-2 block h-3 overflow-hidden rounded-full bg-(--color-muted)">
                  <span
                    className="block h-full rounded-full bg-(--color-primary)"
                    style={{ width: `${Math.round(share * 100)}%` }}
                  />
                </span>
                <span className="mt-1.5 block text-[0.95rem] text-(--color-muted-foreground)">
                  {stats.max > 0 ? `${stats.awarded} of ${stats.max} marks` : "Yours to check"}
                  {stats.max > 0 && stats.selfReview > 0 && `, ${stats.selfReview} to check yourself`}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
