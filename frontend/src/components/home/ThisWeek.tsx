import { usePracticeSummary } from "@/lib/queries";
import { cn } from "@/lib/utils";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The week as seven small targets. A day's bullseye lights up once it has a finished quiz. */
export function ThisWeek({ className }: { className?: string }) {
  const { data } = usePracticeSummary();
  const done = new Set((data?.practice_days_this_week ?? []).map((d) => d.slice(0, 10)));
  const [y, m, d] = (data?.week_start ?? "").slice(0, 10).split("-").map(Number);
  const today = iso(new Date());
  const count = data?.practice_days_count_this_week ?? 0;
  const goal = data?.target_days ?? 0;
  const left = Math.max(0, goal - count);

  return (
    <section
      aria-labelledby="home-week"
      className={cn("flex flex-col justify-between gap-5 rounded-3xl bg-(--color-field) p-6 text-white", className)}
    >
      <div>
        <h2 id="home-week" className="text-lg font-bold">
          This week
        </h2>
        {data && (
          <p className="mt-1 text-white/85">
            {data.weekly_goal_met
              ? "Goal reached. Well done!"
              : count === 0
                ? `Practise on ${goal} days to reach your goal.`
                : `${left} more ${left === 1 ? "day" : "days"} to reach your goal.`}
          </p>
        )}
      </div>
      <ul className="flex justify-between">
        {DAYS.map((name, i) => {
          const date = data ? iso(new Date(y, m - 1, d + i)) : "";
          const hit = done.has(date);
          const isToday = date === today;
          return (
            <li key={name} className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 36 36" className="h-8 w-8 sm:h-9 sm:w-9 lg:h-8 lg:w-8" aria-hidden>
                <circle cx="18" cy="18" r="16" fill={hit ? "white" : "none"} stroke={hit ? "var(--color-azure)" : "white"} strokeOpacity={hit ? 1 : 0.45} strokeWidth={hit ? 4 : 2} />
                <circle cx="18" cy="18" r="7" fill={hit ? "var(--color-aim)" : "white"} fillOpacity={hit ? 1 : 0.18} />
              </svg>
              <span aria-hidden className={cn("w-6 rounded-full pt-0.5 text-center text-sm leading-snug", isToday ? "bg-white font-bold text-(--color-field)" : "text-white/85")}>
                {name[0]}
              </span>
              <span className="sr-only">
                {name}
                {isToday ? ", today" : ""}: {hit ? "practised" : "no practice"}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="font-semibold">
        {data ? `${count} of ${goal} practice days` : "\u00a0"}
      </p>
    </section>
  );
}
