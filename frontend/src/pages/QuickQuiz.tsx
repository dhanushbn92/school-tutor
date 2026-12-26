import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { TargetScene } from "@/components/TargetScene";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { humanError } from "@/lib/api";
import {
  useChapterDetail,
  useChapters,
  useMySections,
  useQuickQuiz,
  useSubjects,
} from "@/lib/queries";
import { labelForSubject } from "@/lib/boards";

type QuizKind = "mixed" | "subjective" | "objective";

const DEFAULT_COUNT_BY_KIND: Record<QuizKind, number> = {
  mixed: 10,
  subjective: 5,
  objective: 10,
};

const KINDS: { key: QuizKind; label: string; hint: string }[] = [
  { key: "mixed", label: "A bit of everything", hint: "10 questions of every type" },
  { key: "objective", label: "Quick answers", hint: "10 to pick or fill in, marked at once" },
  { key: "subjective", label: "Written answers", hint: "5 to write out, then compare with the model answer" },
];

/** Minutes on offer; null is no timer. */
const TIMES: (number | null)[] = [null, 10, 15, 30, 60];

export function QuickQuizPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const presetChapterId = (() => {
    const v = searchParams.get("chapter");
    const n = v ? Number(v) : NaN;
    return Number.isFinite(n) && n > 0 ? n : undefined;
  })();
  const sectionsQ = useMySections();
  const classLevel = sectionsQ.data?.[0]?.class_level ?? undefined;
  // Arriving from a chapter page (?chapter=N): the subject comes from that
  // chapter, which may not be in the learner's own class, so list every
  // subject they can see rather than just one class.
  const subjectsQ = useSubjects(presetChapterId ? undefined : classLevel, {
    fetchAllWhenUndefined: presetChapterId !== undefined,
  });
  const presetQ = useChapterDetail(presetChapterId);
  const [pickedSubjectId, setPickedSubjectId] = useState<number | undefined>();
  const defaultSubjectId =
    presetChapterId !== undefined
      ? (presetQ.data?.subject_id ?? undefined)
      : (subjectsQ.data?.find((s) => s.name === "Science") ?? subjectsQ.data?.[0])?.id;
  const subjectId = pickedSubjectId ?? defaultSubjectId;
  const chaptersQ = useChapters({ class_level: subjectId ? undefined : classLevel, subject_id: subjectId });
  const [pickedChapterId, setPickedChapterId] = useState<number | undefined>(presetChapterId);
  // Until a chapter is picked, the first one of the subject is selected.
  const chapterId = pickedChapterId ?? chaptersQ.data?.[0]?.id;
  const [mode, setMode] = useState<"single" | "cumulative">("single");
  const [kind, setKind] = useState<QuizKind>("mixed");
  const [selectedChapters, setSelectedChapters] = useState<number[]>([]);
  // The timer is on by default: learners expect to see a clock the moment they
  // press Start. "No timer" is one tap away.
  const [minutes, setMinutes] = useState<number | null>(15);

  const quick = useQuickQuiz();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode === "single" && !chapterId) {
      toast.error("Pick a chapter");
      return;
    }
    if (mode === "cumulative" && selectedChapters.length < 2) {
      toast.error("Pick at least 2 chapters for a cumulative test");
      return;
    }
    try {
      const created = await quick.mutateAsync({
        chapter_id: mode === "single" ? chapterId : undefined,
        chapter_ids: mode === "cumulative" ? selectedChapters : undefined,
        question_count: DEFAULT_COUNT_BY_KIND[kind],
        kind,
        // null when the learner left the quiz untimed; an integer
        // when they want the countdown + auto-submit.
        duration_minutes: minutes,
      });
      // Belt-and-braces: also stash the chosen duration in localStorage
      // keyed by the returned assessment id. The take-quiz page reads
      // this as a fallback when assessment.duration_minutes comes back
      // null (which can happen if the running backend hasn't reloaded
      // the QuickQuizRequest schema and silently dropped the field).
      // Teacher-assigned quizzes — where duration is set server-side
      // by NewQuiz / from-bank — don't need this; the take page
      // prefers the server value when it's present.
      try {
        if (minutes !== null) {
          window.localStorage.setItem(
            `dhananjaya:quiz-duration:${created.id}`,
            String(minutes),
          );
        } else {
          // Explicit "untimed" — overwrite any leftover entry so a
          // re-creation with the same id can't inherit a stale timer.
          window.localStorage.removeItem(
            `dhananjaya:quiz-duration:${created.id}`,
          );
        }
      } catch {
        /* private mode / disabled storage — non-fatal */
      }
      navigate(`/assessments/${created.id}/take`);
    } catch (err) {
      toast.error(humanError(err));
    }
  }

  const count = DEFAULT_COUNT_BY_KIND[kind];
  // The board is only worth naming when the list holds more than one.
  const mixedBoards = new Set(subjectsQ.data?.map((s) => s.board)).size > 1;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
      <div>
        <PageHeader
          title="Start a quiz"
          description="Fresh questions every time, drawn from the chapter you choose."
        />
        <form onSubmit={handleSubmit} className="space-y-9">
          <div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="space-y-1.5">
                <Label htmlFor="qq-subject">Subject</Label>
                <Select
                  value={subjectId !== undefined ? String(subjectId) : ""}
                  onValueChange={(v) => {
                    // Radix reports "" while its item list is still settling.
                    if (!v) return;
                    setPickedSubjectId(Number(v));
                    // The old chapter belongs to the previous subject.
                    setPickedChapterId(undefined);
                    setSelectedChapters([]);
                  }}
                >
                  <SelectTrigger id="qq-subject" className="h-12">
                    <SelectValue placeholder="Subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjectsQ.data?.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {mixedBoards ? labelForSubject(s) : s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {mode === "single" && (
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="qq-chapter">Chapter</Label>
                  <Select
                    value={chapterId !== undefined ? String(chapterId) : ""}
                    onValueChange={(v) => v && setPickedChapterId(Number(v))}
                  >
                    <SelectTrigger id="qq-chapter" className="h-12">
                      <SelectValue placeholder="Chapter" />
                    </SelectTrigger>
                    <SelectContent>
                      {chaptersQ.data?.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.chapter_number}. {c.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            {mode === "cumulative" && (
              <fieldset className="mt-4">
                <legend className="mb-1.5 text-sm font-medium">
                  Chapters to mix, two or more ({selectedChapters.length} picked)
                </legend>
                <div className="max-h-72 overflow-y-auto rounded-xl border border-(--color-input) p-2">
                  {chaptersQ.data?.map((c) => (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-(--color-muted)"
                    >
                      <input
                        type="checkbox"
                        className="h-5 w-5 accent-(--color-primary)"
                        checked={selectedChapters.includes(c.id)}
                        onChange={() =>
                          setSelectedChapters((prev) =>
                            prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id],
                          )
                        }
                      />
                      <span>
                        {c.chapter_number}. {c.title}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <button
              type="button"
              onClick={() => setMode((m) => (m === "single" ? "cumulative" : "single"))}
              className="mt-3 rounded font-semibold text-(--color-primary) hover:underline focus-visible:outline-2 focus-visible:outline-(--color-ring)"
            >
              {mode === "single" ? "Mix several chapters instead" : "Use just one chapter instead"}
            </button>
          </div>

          <fieldset>
            <legend className="mb-3 text-xl font-bold">What kind?</legend>
            <div className="divide-y divide-(--color-border) overflow-hidden rounded-2xl border border-(--color-border)">
              {KINDS.map((k) => (
                <label
                  key={k.key}
                  className="flex cursor-pointer items-center gap-4 px-5 py-4 hover:bg-(--color-muted) has-checked:bg-(--color-secondary) has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-(--color-ring)"
                >
                  <input
                    type="radio"
                    name="qq-kind"
                    className="h-5 w-5 shrink-0 accent-(--color-primary)"
                    checked={kind === k.key}
                    onChange={() => setKind(k.key)}
                  />
                  <span>
                    <span className="block font-semibold leading-snug">{k.label}</span>
                    <span className="block text-[0.95rem] text-(--color-muted-foreground)">{k.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-xl font-bold">Against the clock?</legend>
            <div className="flex flex-wrap gap-2">
              {TIMES.map((t) => (
                <label
                  key={t ?? "none"}
                  className="cursor-pointer rounded-xl border border-(--color-input) px-4 pb-2 pt-2.5 font-semibold hover:bg-(--color-muted) has-checked:border-(--color-primary) has-checked:bg-(--color-primary) has-checked:text-(--color-primary-foreground) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--color-ring)"
                >
                  <input
                    type="radio"
                    name="qq-time"
                    className="sr-only"
                    checked={minutes === t}
                    onChange={() => setMinutes(t)}
                  />
                  {t === null ? "No timer" : `${t} minutes`}
                </label>
              ))}
            </div>
            <p className="mt-2.5 text-[0.95rem] text-(--color-muted-foreground)">
              {minutes === null
                ? "Take as long as you like."
                : "Your answers are handed in when the time is up."}
            </p>
          </fieldset>

          <Button type="submit" size="xl" variant="aim" className="w-full sm:w-auto" disabled={quick.isPending}>
            {quick.isPending && <Loader2 className="h-5 w-5 animate-spin" />}
            Start {count} questions
          </Button>
        </form>
      </div>

      <aside className="sticky top-28 hidden h-[34rem] self-start overflow-hidden rounded-3xl bg-(--color-field) p-8 text-white lg:block">
        <p className="font-display text-3xl font-extrabold leading-tight">
          {count} questions, {count} arrows
        </p>
        <p className="mt-3 text-lg text-white/85">
          Every right answer lands one in the centre of the target.
        </p>
        <TargetScene arrows={[]} className="absolute -bottom-20 -right-20 w-[25rem]" />
      </aside>
    </div>
  );
}
