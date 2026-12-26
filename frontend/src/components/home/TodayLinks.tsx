import { Link } from "react-router-dom";
import { ChevronRight, ClipboardList, PlayCircle, RotateCcw } from "lucide-react";
import { useFeaturedVideos, useMyMistakes } from "@/lib/queries";

/** Plain links to whatever else is waiting. Rows with nothing in them are left out. */
export function TodayLinks({ quizzesWaiting }: { quizzesWaiting: number }) {
  const mistakes = useMyMistakes({ limit: 1 }).data?.total_active ?? 0;
  const videos = useFeaturedVideos().data?.total_videos ?? 0;

  const rows = [
    quizzesWaiting > 0 && {
      to: "/assessments",
      icon: ClipboardList,
      title: `${quizzesWaiting} ${quizzesWaiting === 1 ? "quiz" : "quizzes"} to take`,
      hint: "Ready when you are",
    },
    mistakes > 0 && {
      to: "/me/mistakes",
      icon: RotateCcw,
      title: `${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"} to fix`,
      hint: "The fastest way to improve",
    },
    videos > 0 && {
      to: "/videos",
      icon: PlayCircle,
      title: `${videos} video ${videos === 1 ? "lesson" : "lessons"}`,
      hint: "Watch, then practise",
    },
  ].filter((r) => r !== false);
  if (rows.length === 0) return null;

  return (
    <ul className="grid divide-y divide-(--color-border) border-y border-(--color-border) sm:auto-cols-fr sm:grid-flow-col sm:divide-x sm:divide-y-0">
      {rows.map((r) => (
        <li key={r.to}>
          <Link
            to={r.to}
            className="group flex h-full items-center gap-4 px-2 py-5 transition-colors hover:bg-(--color-muted) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-ring) sm:px-5"
          >
            <r.icon className="h-6 w-6 shrink-0 text-(--color-primary)" aria-hidden />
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
