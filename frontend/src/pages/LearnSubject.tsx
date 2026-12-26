import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2, PlayCircle } from "lucide-react";
import { SubjectMark } from "@/components/SubjectCover";
import { Target } from "@/components/Target";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { useAuth } from "@/lib/auth";
import { goalShares, pickBestPlace, rollupChapters, type ChapterRollup } from "@/lib/progress";
import {
  useBooks,
  useChapters,
  useClasses,
  useFeaturedVideos,
  useMySections,
  useMyStudents,
  useStudentMastery,
  useSubjects,
} from "@/lib/queries";
import { subjectTheme, subjectVar } from "@/lib/subjectTheme";
import type { Chapter } from "@/lib/types";
import { cn } from "@/lib/utils";

/** One subject: its cover, then its chapters as a path of targets, book by book. */
export function LearnSubjectPage() {
  const { subjectId: subjectIdParam } = useParams();
  const subjectId = subjectIdParam ? Number(subjectIdParam) : undefined;
  const { user } = useAuth();
  const isLearner = user?.role === "student" || user?.role === "individual_learner";

  // Fetch all subjects (no class filter) so we can find this subject regardless
  // of the viewer's role or section; useSubjects(undefined) is gated by default.
  const subjectsQ = useSubjects(undefined, { fetchAllWhenUndefined: true });
  const classesQ = useClasses();
  const subject = subjectsQ.data?.find((s) => s.id === subjectId);
  const classLevel = classesQ.data?.find((c) => c.id === subject?.class_id)?.level;

  const chaptersQ = useChapters({ subject_id: subjectId });
  const booksQ = useBooks({ subject_id: subjectId });
  const featuredQ = useFeaturedVideos();
  const videosByChapter = useMemo(() => {
    const m = new Map<number, number>();
    for (const c of featuredQ.data?.chapters ?? []) m.set(c.chapter_id, c.video_count);
    return m;
  }, [featuredQ.data]);

  // Same mastery query as the home page, so it is usually already cached.
  const sectionsQ = useMySections();
  const section = sectionsQ.data?.[0];
  const studentsQ = useMyStudents(isLearner ? section?.id : undefined);
  const myStudent = studentsQ.data?.find((st) => st.user_id === user?.id);
  const masteryQ = useStudentMastery({
    student_id: myStudent?.id,
    class_level: section?.class_level ?? undefined,
    allSubjects: true,
  });
  const rollups = useMemo(
    () => rollupChapters(masteryQ.data).filter((c) => c.subject_id === subjectId),
    [masteryQ.data, subjectId],
  );
  const rollupById = new Map(rollups.map((r) => [r.chapter_id, r]));
  const current = isLearner ? pickBestPlace(rollups) : null;
  const shares = goalShares(rollups);

  // Chapter numbers restart in every book, so subjects with more than one book
  // are shown book by book.
  const books = (booksQ.data ?? [])
    .map((b) => ({ ...b, chapters: (chaptersQ.data ?? []).filter((c) => c.book_id === b.id) }))
    .filter((b) => b.chapters.length > 0);

  const color = subjectVar(subjectTheme(subject?.name));
  const chapterCount = chaptersQ.data?.length ?? 0;

  return (
    <div>
      <Link
        to={classLevel ? `/learn?class=${classLevel}` : "/learn"}
        className="inline-flex items-center gap-1.5 rounded font-semibold text-(--color-muted-foreground) hover:text-(--color-foreground)"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All subjects
      </Link>

      <header
        className="relative mt-4 isolate flex min-h-52 flex-col justify-center overflow-hidden rounded-3xl p-6 text-white sm:min-h-64 sm:p-9"
        style={{ background: color }}
      >
        {subject && (
          <SubjectMark
            name={subject.name}
            className="absolute right-6 top-1/2 -z-10 -translate-y-1/2 text-[10rem] opacity-20 sm:right-12 sm:text-[12rem] sm:opacity-100"
          />
        )}
        <div className="sm:max-w-[60%]">
          <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">
            {subject?.name ?? "Subject"}
          </h1>
          <p className="mt-2 text-lg text-white/90">
            {subject &&
              `Class ${classLevel ?? ""}, ${subject.board}. ${chapterCount} ${chapterCount === 1 ? "chapter" : "chapters"}`}
            {rollups.length > 0 &&
              `, ${rollups.reduce((n, c) => n + c.outcomes_mastered, 0)} of ${rollups.reduce((n, c) => n + c.outcomes_total, 0)} goals mastered`}
            .
          </p>
          {current && (
            <Button asChild size="xl" className="mt-7 max-w-full bg-white text-(--color-foreground) hover:bg-white/85">
              <Link to={`/learn/chapters/${current.chapter_id}`}>
                <span className="truncate">
                  {shares.tried > 0 ? "Carry on with" : "Start"} chapter {current.chapter_number}
                </span>
              </Link>
            </Button>
          )}
        </div>
      </header>

      {chaptersQ.isLoading || booksQ.isLoading ? (
        <div className="mt-8 flex items-center gap-2 text-(--color-muted-foreground)">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading chapters…
        </div>
      ) : chapterCount === 0 ? (
        <Empty
          scene="compass"
          accent={color}
          title="No chapters yet"
          description="Once chapters are added to this subject, they'll show up here ready to explore."
          className="mt-8"
        />
      ) : (
        <div className="mt-10 space-y-12">
          {books.map((b) => (
            <section key={b.id} aria-label={b.title}>
              {books.length > 1 && <h2 className="mb-3 text-2xl font-bold">{b.title}</h2>}
              <ol>
                {b.chapters.map((c, i) => (
                  <ChapterStop
                    key={c.id}
                    chapter={c}
                    rollup={rollupById.get(c.id)}
                    color={color}
                    videos={videosByChapter.get(c.id) ?? 0}
                    isCurrent={c.id === current?.chapter_id}
                    isLast={i === b.chapters.length - 1}
                  />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function ChapterStop({
  chapter,
  rollup,
  color,
  videos,
  isCurrent,
  isLast,
}: {
  chapter: Chapter;
  /** Missing for staff, and for chapters outside the learner's own class. */
  rollup: ChapterRollup | undefined;
  color: string;
  videos: number;
  isCurrent: boolean;
  isLast: boolean;
}) {
  const shares = goalShares(rollup ? [rollup] : []);
  const status = !rollup
    ? null
    : rollup.status === "MASTERED"
      ? "Mastered"
      : rollup.outcomes_attempted > 0
        ? `${rollup.outcomes_mastered} of ${rollup.outcomes_total} goals mastered`
        : null;
  return (
    <li className="relative">
      {!isLast && (
        <span
          aria-hidden
          className="absolute bottom-[-1.25rem] left-[2.375rem] top-[4.25rem] w-1 rounded-full bg-(--color-border)"
        />
      )}
      <Link
        to={`/learn/chapters/${chapter.id}`}
        aria-current={isCurrent ? "step" : undefined}
        className={cn(
          "group flex items-center gap-5 rounded-2xl px-3 py-3.5 transition-colors hover:bg-(--color-muted) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-ring)",
          isCurrent && "bg-(--color-muted)",
        )}
      >
        <Target mastered={shares.mastered} tried={shares.tried} color={color} size={56} className="relative" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-bold leading-snug [overflow-wrap:anywhere] md:text-xl">
            <span className="mr-2 tabular-nums" style={{ color }}>
              {chapter.chapter_number}
            </span>
            {chapter.title}
          </span>
          {(isCurrent || status || videos > 0) && (
            <span className="mt-0.5 flex flex-wrap gap-x-4 text-[0.95rem] text-(--color-muted-foreground)">
              {isCurrent && <b className="font-semibold text-(--color-foreground)">You are here</b>}
              {status && <span>{status}</span>}
              {videos > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <PlayCircle className="h-4 w-4" aria-hidden />
                  {videos} {videos === 1 ? "video" : "videos"}
                </span>
              )}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
