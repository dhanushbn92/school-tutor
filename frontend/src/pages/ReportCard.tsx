import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/layout/PageHeader";
import { Target } from "@/components/Target";
import { Disclosure } from "@/components/Disclosure";
import { MasteryHeatmap } from "@/components/MasteryHeatmap";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Empty } from "@/components/ui/empty";
import { useAuth } from "@/lib/auth";
import {
  useMyAssessments,
  useMySections,
  useMyStudents,
  usePracticeSummary,
  useStudentMastery,
  useStudentTrend,
  useSubjects,
} from "@/lib/queries";
import { goalShares, pickBestPlace, rollupChapters, rollupSubjects } from "@/lib/progress";
import { subjectTheme, subjectVar } from "@/lib/subjectTheme";
import { cn, formatDateTime, formatPercent } from "@/lib/utils";
import { BUCKET_LABEL } from "@/lib/types";
import type { CognitiveBucket } from "@/lib/types";

export function ReportCardPage() {
  const { user } = useAuth();
  const isIndividual = user?.role === "individual_learner";
  const firstName = (user?.full_name ?? "").split(/\s+/)[0];

  const sectionsQ = useMySections();
  const section = sectionsQ.data?.[0];
  const subjectsQ = useSubjects(section?.class_level ?? undefined);
  const studentsQ = useMyStudents(section?.id);
  const myStudent = studentsQ.data?.find((s) => s.user_id === user?.id);

  // The whole-syllabus grid decides which subject to open first (the one the
  // learner has practised most) and powers the friendly summary line.
  const allQ = useStudentMastery({
    student_id: myStudent?.id,
    class_level: section?.class_level ?? undefined,
    allSubjects: true,
  });
  const subjectRollups = useMemo(
    () => rollupSubjects(rollupChapters(allQ.data)),
    [allQ.data],
  );
  const practiceQ = usePracticeSummary();

  const [pickedSubject, setPickedSubject] = useState<number | undefined>();
  const mostPractised = useMemo(() => {
    let best: { id: number; attempted: number } | null = null;
    for (const r of subjectRollups) {
      if (r.subject_id === null) continue;
      const attempted = r.chapters.reduce((n, c) => n + c.outcomes_attempted, 0);
      if (attempted > 0 && (best === null || attempted > best.attempted)) {
        best = { id: r.subject_id, attempted };
      }
    }
    return best?.id;
  }, [subjectRollups]);
  const chosenSubject = pickedSubject ?? mostPractised ?? subjectsQ.data?.[0]?.id;

  const masteryQ = useStudentMastery({
    student_id: myStudent?.id,
    class_level: section?.class_level ?? undefined,
    subject_id: chosenSubject,
  });
  const trendQ = useStudentTrend({
    student_id: myStudent?.id,
    subject_id: chosenSubject,
  });
  const assessmentsQ = useMyAssessments();

  const nextStep = useMemo(
    () => pickBestPlace(rollupChapters(masteryQ.data)),
    [masteryQ.data],
  );

  if (sectionsQ.isLoading || studentsQ.isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-(--color-muted-foreground)">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </div>
    );
  }

  const summary = masteryQ.data?.summary;
  const trend = trendQ.data;
  const evaluatedAssessments = (assessmentsQ.data ?? []).filter((a) => {
    if (chosenSubject !== undefined && a.subject_id !== chosenSubject) return false;
    return a.status === "PUBLISHED" || a.status === "CLOSED";
  });

  const { strengths, weaknesses } = pickHighlights(masteryQ.data);
  const grade = computeGrade(trend?.summary.average_percentage ?? null);
  const bestScore = trend?.series.length
    ? Math.max(...trend.series.map((p) => p.percentage))
    : null;
  const practiseHref = (chapterId: number) =>
    isIndividual
      ? `/quick-quiz?chapter=${chapterId}`
      : `/learn/chapters/${chapterId}?tab=worksheets`;

  const chosen = subjectRollups.find((r) => r.subject_id === chosenSubject);
  const chosenName = subjectsQ.data?.find((x) => x.id === chosenSubject)?.name ?? "This subject";
  const shares = goalShares(chosen?.chapters ?? []);

  return (
    <div className="space-y-10">
      <PageHeader
        title="Report card"
        description={friendlySummary({
          firstName,
          average: allQ.data?.summary.average_mastery ?? null,
          practiceDays: practiceQ.data?.practice_days_count_this_week,
          strongestSubject: strongestSubjectName(subjectRollups),
        })}
      />

      {subjectsQ.data && subjectsQ.data.length > 1 && (
        <div
          className="-mx-2 flex gap-1 overflow-x-auto px-2 pb-2"
          role="group"
          aria-label="Choose a subject"
        >
          {subjectsQ.data.map((s) => {
            const sub = goalShares(
              subjectRollups.find((r) => r.subject_id === s.id)?.chapters ?? [],
            );
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setPickedSubject(s.id)}
                aria-pressed={chosenSubject === s.id}
                className={cn(
                  "flex min-w-28 flex-1 flex-col items-center gap-2 rounded-2xl px-2 pb-3 pt-4 text-center text-[0.95rem] font-semibold leading-tight transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-ring)",
                  chosenSubject === s.id
                    ? "bg-(--color-secondary) text-(--color-foreground)"
                    : "text-(--color-muted-foreground) hover:bg-(--color-muted) hover:text-(--color-foreground)",
                )}
              >
                <Target
                  mastered={sub.mastered}
                  tried={sub.tried}
                  color={subjectVar(subjectTheme(s.name))}
                  size={64}
                />
                {s.name}
              </button>
            );
          })}
        </div>
      )}

      <section className="grid items-center gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12">
        <Target
          mastered={shares.mastered}
          tried={shares.tried}
          color={subjectVar(subjectTheme(chosenName))}
          size={220}
          className="mx-auto h-auto w-40 md:w-56"
        />
        <div>
          <h2 className="text-3xl font-extrabold leading-tight md:text-4xl">
            {chosenName}: {chosen?.outcomes_mastered ?? 0} of{" "}
            {summary?.outcomes_total ?? chosen?.outcomes_total ?? 0} goals mastered
          </h2>
          <dl className="mt-5 grid max-w-2xl gap-x-10 border-t border-(--color-border) sm:grid-cols-2">
            <Fact label="Goals tried so far">{summary?.outcomes_attempted ?? 0}</Fact>
            <Fact label="Average mastery">
              {formatPercent(summary?.average_mastery)}
              {grade.label.length === 1 && grade.label !== "—" && `, grade ${grade.label}`}
            </Fact>
            <Fact label="Quizzes taken">{trend?.summary.tests_evaluated ?? 0}</Fact>
            <Fact label="Best score">{bestScore !== null ? `${bestScore}%` : "None yet"}</Fact>
          </dl>
          <p className="mt-4 text-(--color-muted-foreground)">{grade.note}</p>
        </div>
      </section>

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section className="flex flex-col items-start rounded-3xl bg-(--color-field) p-7 text-white sm:p-8">
          <h2 className="text-2xl font-extrabold leading-snug [overflow-wrap:anywhere]">
            {nextStep ? `Aim at ${nextStep.chapter_title} next` : "Take your first quiz"}
          </h2>
          <p className="mb-7 mt-2 text-lg leading-snug text-white/85">
            {!nextStep
              ? "Your best next step shows up here once you have some results."
              : nextStep.mastery !== null && nextStep.attempts > 0
                ? `You are at ${Math.round(nextStep.mastery * 100)}% here. One short quiz lifts it fastest.`
                : "You have not tried this one yet. A short quiz is a good start."}
          </p>
          <Button asChild size="xl" variant="aim" className="mt-auto">
            <Link
              to={
                nextStep
                  ? practiseHref(nextStep.chapter_id)
                  : isIndividual
                    ? "/quick-quiz"
                    : "/assessments"
              }
            >
              {nextStep ? "Practise" : isIndividual ? "Start a quiz" : "My quizzes"}
            </Link>
          </Button>
        </section>

        <section>
          <h2 className="text-2xl font-bold">How you think</h2>
          <p className="mt-1 text-(--color-muted-foreground)">Average mastery by kind of question</p>
          <div className="mt-5 space-y-5">
            {(["FACTUAL", "UNDERSTANDING", "APPLICATION"] as CognitiveBucket[]).map((b) => {
              const value = summary?.by_bucket?.[b]?.average_mastery ?? null;
              return (
                <div key={b}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-semibold">{BUCKET_LABEL[b]}</span>
                    <span className="tabular-nums text-(--color-muted-foreground)">
                      {value === null ? "Not tried yet" : formatPercent(value)}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-(--color-muted)">
                    <div
                      className="h-full rounded-full bg-(--color-primary)"
                      style={{ width: `${Math.round((value ?? 0) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        <section>
          <h2 className="text-2xl font-bold">Strengths</h2>
          <p className="mt-1 text-(--color-muted-foreground)">
            Topics you are consistently scoring 75% or more on.
          </p>
          {strengths.length === 0 ? (
            <Empty
              title="Not enough data yet"
              description="Take a few more quizzes and your strongest topics will appear here."
              className="border-0 py-4"
            />
          ) : (
            <ul className="mt-3 divide-y divide-(--color-border)">
              {strengths.map((o) => (
                <li key={`${o.chapter_id}-${o.code}`} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 font-semibold leading-snug">{o.description}</div>
                    <div className="text-sm text-(--color-muted-foreground)">
                      Chapter {o.chapter_number}, {o.chapter_title}
                    </div>
                  </div>
                  <b className="text-sm text-(--color-success)">{Math.round((o.mastery ?? 0) * 100)}%</b>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="text-2xl font-bold">To improve</h2>
          <p className="mt-1 text-(--color-muted-foreground)">
            Mastery below 60%. Focus your next quizzes here.
          </p>
          {weaknesses.length === 0 ? (
            <Empty
              title="Nothing flagged"
              description="You are holding above 60% on every attempted topic. Keep going!"
              className="border-0 py-4"
            />
          ) : (
            <ul className="mt-3 divide-y divide-(--color-border)">
              {weaknesses.map((o) => (
                <li key={`${o.chapter_id}-${o.code}`} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 font-semibold leading-snug">{o.description}</div>
                    <div className="text-sm text-(--color-muted-foreground)">
                      Chapter {o.chapter_number}, {o.chapter_title}
                    </div>
                  </div>
                  <b className="text-sm text-(--color-warning)">{Math.round((o.mastery ?? 0) * 100)}%</b>
                  <Button asChild size="sm" variant="secondary" className="rounded-lg">
                    <Link to={practiseHref(o.chapter_id)}>Practise</Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Disclosure title="Topic map, score trend and test history">
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              {masteryQ.data ? (
                <MasteryHeatmap
                  title="Topic mastery map"
                  description="Colour shows your running mastery per learning outcome."
                  chapters={masteryQ.data.chapters.map((ch) => ({
                    chapter_id: ch.chapter_id,
                    chapter_number: ch.chapter_number,
                    chapter_title: ch.chapter_title,
                    outcomes: ch.outcomes.map((o) => ({
                      code: o.code,
                      description: o.description,
                      mastery: o.mastery,
                      attempts: o.attempts,
                      buckets: o.buckets,
                    })),
                  }))}
                />
              ) : (
                <Card>
                  <CardContent className="py-8">
                    <Empty title="No mastery data yet" />
                  </CardContent>
                </Card>
              )}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Score trend</CardTitle>
                <CardDescription>Evaluated tests over time.</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {trend && trend.series.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={trend.series.map((p, i) => ({
                        index: i + 1,
                        name: p.assessment_title,
                        percentage: p.percentage,
                      }))}
                      margin={{ top: 8, right: 12, bottom: 0, left: -12 }}
                    >
                      <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
                      <XAxis dataKey="index" tickLine={false} axisLine={false} fontSize={11} />
                      <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={11} unit="%" />
                      <Tooltip
                        contentStyle={{ borderRadius: 8, border: "1px solid var(--color-border)" }}
                        labelFormatter={(_, p) => p[0]?.payload?.name ?? ""}
                        formatter={(v) => [`${v}%`, "Score"] as [string, string]}
                      />
                      <Line
                        type="monotone"
                        dataKey="percentage"
                        stroke="var(--color-primary)"
                        strokeWidth={2.5}
                        dot={{ r: 4, strokeWidth: 2 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty title="No tests evaluated yet" className="border-0 py-6" />
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Test history</CardTitle>
              <CardDescription>
                All published or closed assessments in this subject. Scores show as percentages.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {evaluatedAssessments.length === 0 ? (
                <Empty title="No tests yet" className="border-0 py-6" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-sm text-(--color-muted-foreground)">
                      <tr>
                        <th className="pb-2 pr-3">Title</th>
                        <th className="pb-2 pr-3">Type</th>
                        <th className="pb-2 pr-3">Total marks</th>
                        <th className="pb-2 pr-3">Date</th>
                        <th className="pb-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {evaluatedAssessments.map((a) => (
                        <tr key={a.id} className="border-t border-(--color-border)">
                          <td className="py-2 pr-3">
                            <Link
                              to={`/assessments/${a.id}/take`}
                              className="text-(--color-primary) hover:underline"
                            >
                              {a.title}
                            </Link>
                          </td>
                          <td className="py-2 pr-3">
                            <Badge variant="outline">{a.type}</Badge>
                          </td>
                          <td className="py-2 pr-3">{a.total_marks}</td>
                          <td className="py-2 pr-3 text-(--color-muted-foreground)">
                            {formatDateTime(a.published_at)}
                          </td>
                          <td className="py-2">
                            <Badge
                              variant={
                                a.status === "PUBLISHED" ? "success" : a.status === "CLOSED" ? "secondary" : "warning"
                              }
                            >
                              {a.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </Disclosure>
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-(--color-border) py-3">
      <dt className="text-(--color-muted-foreground)">{label}</dt>
      <dd className="font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

/** One friendly line that opens the page, based on what the learner has done. */
function friendlySummary({
  firstName,
  average,
  practiceDays,
  strongestSubject,
}: {
  firstName: string;
  average: number | null;
  practiceDays: number | undefined;
  strongestSubject: string | null;
}): string {
  const name = firstName ? `, ${firstName}` : "";
  if (average === null) {
    return `Welcome${name}. Take a quiz and your report card will start to fill in.`;
  }
  const head = average >= 0.6 ? `You are doing well${name}.` : `Keep going${name}.`;
  const bits: string[] = [];
  if (practiceDays !== undefined) {
    bits.push(`you practised ${practiceDays} ${practiceDays === 1 ? "day" : "days"} this week`);
  }
  bits.push(`your average mastery is ${Math.round(average * 100)}%`);
  const joined = bits.join(" and ");
  const sentence = `${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`;
  const strongest = strongestSubject ? ` ${strongestSubject} is your strongest subject.` : "";
  return `${head} ${sentence}${strongest}`;
}

/** The subject whose attempted chapters have the highest average mastery. */
function strongestSubjectName(
  subjects: { subject_name: string; chapters: { average_mastery: number | null }[] }[],
): string | null {
  let best: { name: string; avg: number } | null = null;
  for (const s of subjects) {
    const vals = s.chapters
      .map((c) => c.average_mastery)
      .filter((v): v is number => v !== null);
    if (vals.length === 0) continue;
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    if (best === null || avg > best.avg) best = { name: s.subject_name, avg };
  }
  return best?.name ?? null;
}

interface OutcomeHighlight {
  chapter_id: number;
  chapter_number: number;
  chapter_title: string;
  code: string;
  description: string;
  mastery: number | null;
}

function pickHighlights(
  grid:
    | {
        chapters: {
          chapter_id: number;
          chapter_number: number;
          chapter_title: string;
          outcomes: { code: string; description: string; mastery: number | null; attempts: number }[];
        }[];
      }
    | undefined,
): { strengths: OutcomeHighlight[]; weaknesses: OutcomeHighlight[] } {
  if (!grid) return { strengths: [], weaknesses: [] };
  const attempted: OutcomeHighlight[] = [];
  for (const ch of grid.chapters) {
    for (const o of ch.outcomes) {
      if (o.attempts > 0 && o.mastery !== null) {
        attempted.push({
          chapter_id: ch.chapter_id,
          chapter_number: ch.chapter_number,
          chapter_title: ch.chapter_title,
          code: o.code,
          description: o.description,
          mastery: o.mastery,
        });
      }
    }
  }
  const strengths = attempted
    .filter((o) => (o.mastery ?? 0) >= 0.75)
    .sort((a, b) => (b.mastery ?? 0) - (a.mastery ?? 0))
    .slice(0, 5);
  const weaknesses = attempted
    .filter((o) => (o.mastery ?? 1) < 0.6)
    .sort((a, b) => (a.mastery ?? 1) - (b.mastery ?? 1))
    .slice(0, 5);
  return { strengths, weaknesses };
}

function computeGrade(
  averagePercent: number | null,
): { label: string; note: string; intent: "default" | "success" | "warning" | "danger" } {
  if (averagePercent === null || averagePercent === undefined) {
    return { label: "—", note: "Take a few quizzes to see your grade.", intent: "default" };
  }
  if (averagePercent >= 85) return { label: "A", note: "Excellent. Keep it up!", intent: "success" };
  if (averagePercent >= 70) return { label: "B", note: "Strong. Push for an A!", intent: "success" };
  if (averagePercent >= 55) return { label: "C", note: "On track. Focus areas help.", intent: "default" };
  if (averagePercent >= 40) return { label: "D", note: "Practise weak topics this week.", intent: "warning" };
  return { label: "Needs focus", note: "Schedule daily practice quizzes.", intent: "danger" };
}
