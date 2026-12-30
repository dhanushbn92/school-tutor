import { useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import studentShot from "@/assets/welcome/role-student.webp";
import parentShot from "@/assets/welcome/role-parent.webp";
import teacherShot from "@/assets/welcome/role-teacher.webp";
import schoolShot from "@/assets/welcome/role-school.webp";

const ROLES = [
  {
    key: "student",
    tab: "Students",
    title: "Know exactly what to practise next",
    points: ["The reason behind every answer", "Your strengths, and what to improve", "Flashcards and speedruns for busy days"],
    action: "Create a learning account",
    to: "/signup-individual",
    image: studentShot,
    alt: "A quiz result: eight of ten arrows on target, with a breakdown by kind of question",
  },
  {
    key: "parent",
    tab: "Parents",
    title: "See the effort, not only the marks",
    points: ["How often your child practises", "What is going well, and what is still growing", "Send a note that appears on their home page"],
    action: "Join with your child's code",
    to: "/signup-parent",
    image: parentShot,
    alt: "A parent's view of their child's practice days and progress",
  },
  {
    key: "teacher",
    tab: "Teachers",
    title: "See the weak spot before the exam does",
    points: ["A mastery map of the whole class", "The weakest goals, listed for you", "Quizzes built from an approved question bank"],
    action: "Sign in",
    to: "/login",
    image: teacherShot,
    alt: "A teacher's heat map showing class mastery for every learning goal",
  },
  {
    key: "school",
    tab: "Schools",
    title: "One view of every class",
    points: ["Set up classes, teachers and students", "Compare progress across sections", "Your school's data stays separate from others"],
    action: "Set up your school",
    to: "/signup-school",
    image: schoolShot,
    alt: "A school administrator's dashboard with classes, students and quizzes",
  },
];

/** What each kind of person gets, shown on their own real screen. */
export function RoleTabs() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const role = ROLES[active];

  function onKeyDown(e: KeyboardEvent) {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!move) return;
    e.preventDefault();
    const to = (active + move + ROLES.length) % ROLES.length;
    setActive(to);
    tabs.current[to]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label="Who it is for" onKeyDown={onKeyDown} className="grid grid-cols-2 gap-2 sm:inline-flex">
        {ROLES.map((r, i) => (
          <button
            key={r.key}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`role-tab-${r.key}`}
            aria-selected={i === active}
            aria-controls="role-panel"
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className={cn(
              "min-h-12 rounded-xl px-6 pt-0.5 font-display text-lg font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--color-ring)",
              i === active ? "bg-(--color-foreground) text-white" : "bg-white hover:bg-(--color-secondary)",
            )}
          >
            {r.tab}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id="role-panel"
        aria-labelledby={`role-tab-${role.key}`}
        className="mt-8 grid items-center gap-x-12 gap-y-8 lg:grid-cols-[1fr_1.75fr]"
      >
        <div>
          <h3 className="text-3xl font-extrabold leading-tight sm:text-4xl">{role.title}</h3>
          <ul className="mt-6 space-y-3 text-lg">
            {role.points.map((p) => (
              <li key={p} className="flex gap-3 leading-snug">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-(--color-primary)" strokeWidth={3} aria-hidden />
                {p}
              </li>
            ))}
          </ul>
          <Link
            to={role.to}
            className="mt-7 inline-flex min-h-12 items-center gap-2 rounded text-lg font-bold text-(--color-primary) underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-(--color-ring)"
          >
            {role.action}
            <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
        </div>
        <img
          key={role.key}
          src={role.image}
          alt={role.alt}
          width={1475}
          height={925}
          loading="lazy"
          className="role-shot w-full rounded-2xl bg-white shadow-[0_30px_70px_-25px_oklch(41%_0.175_262/0.45)] lg:w-[116%] lg:max-w-none"
        />
      </div>
    </div>
  );
}
