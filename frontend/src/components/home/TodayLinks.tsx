import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ClipboardList, PlayCircle, RotateCcw } from "lucide-react";
import { useFeaturedVideos, useMyMistakes } from "@/lib/queries";

/** Whatever else is waiting, one colour each. Tiles with nothing in them are left out. */
export function TodayLinks({ quizzesWaiting }: { quizzesWaiting: number }) {
  const mistakes = useMyMistakes({ limit: 1 }).data?.total_active ?? 0;
  const videos = useFeaturedVideos().data?.total_videos ?? 0;

  const rows = [
    quizzesWaiting > 0 && {
      to: "/assessments",
      icon: ClipboardList,
      color: "var(--color-primary)",
      title: `${quizzesWaiting} ${quizzesWaiting === 1 ? "quiz" : "quizzes"} to take`,
      hint: "Ready when you are",
    },
    mistakes > 0 && {
      to: "/me/mistakes",
      icon: RotateCcw,
      color: "var(--color-subject-social)",
      title: `${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"} to fix`,
      hint: "The fastest way to improve",
    },
    videos > 0 && {
      to: "/videos",
      icon: PlayCircle,
      color: "var(--color-subject-english)",
      title: `${videos} video ${videos === 1 ? "lesson" : "lessons"}`,
      hint: "Watch, then practise",
    },
  ].filter((r) => r !== false);
  if (rows.length === 0) return null;

  return (
    <ul className="grid gap-4 sm:auto-cols-fr sm:grid-flow-col">
      {rows.map((r) => (
        <li key={r.to}>
          <Link
            to={r.to}
            style={{ "--tile": r.color } as CSSProperties}
            className="group flex h-full items-center gap-3.5 rounded-2xl bg-[color-mix(in_oklab,var(--tile)_9%,white)] p-3.5 transition-colors hover:bg-[color-mix(in_oklab,var(--tile)_16%,white)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-ring)"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-(--tile) text-white">
              <r.icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold leading-snug">{r.title}</span>
              <span className="block text-sm text-(--color-muted-foreground)">{r.hint}</span>
            </span>
            <ChevronRight
              className="h-5 w-5 shrink-0 text-(--color-muted-foreground) transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
