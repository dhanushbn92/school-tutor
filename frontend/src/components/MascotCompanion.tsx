import { useEffect, useRef, useState } from "react";
import { Bell, CalendarDays, Lightbulb, Trophy } from "lucide-react";
import { MascotFigure } from "@/components/mascot/MascotFigure";
import { MascotMotion } from "@/components/mascot/MascotMotion";
import { MascotMenu } from "@/components/mascot/MascotMenu";
import { useAuth } from "@/lib/auth";
import { useMascot, type MascotBubbleIcon, type MascotMood } from "@/lib/mascotContext";
import { GREETING_POSE, MOOD_POSES } from "@/lib/mascotPoses";
import { useMascotState } from "@/lib/queries";

/**
 * Dhananjaya's learning buddy: a full-body robot standing in the bottom-right
 * corner of every learner page.
 *
 * - Its expression and a small animation follow the global MascotContext mood;
 *   pages dispatch reactions through `useMascot().reactWith(...)`.
 * - Clicking it opens a menu of places to go next.
 *
 * Visibility is controlled three ways:
 *   1. Role gating: only mounts for `student` / `individual_learner`.
 *   2. Server-side `enabled` flag (per user, persisted to
 *      `learner_mascot_state.enabled`), so the choice follows the learner
 *      across devices.
 *   3. Local "hidden for this session": hides the mascot until the next
 *      reload, without touching the server flag.
 */

/** Bubble icon used when a reaction does not name one. */
const DEFAULT_ICON: Partial<Record<MascotMood, MascotBubbleIcon>> = {
  REMINDER: "bell",
  VICTORY: "trophy",
  HINT: "bulb",
};

export function MascotCompanion() {
  const { user } = useAuth();
  const isLearner =
    user?.role === "student" || user?.role === "individual_learner";

  const mascotQ = useMascotState(isLearner);
  const { mood, message, icon } = useMascot();
  const [hiddenThisSession, setHiddenThisSession] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close the menu on an outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  if (!isLearner) return null;
  if (!mascotQ.data || !mascotQ.data.enabled) return null;
  if (hiddenThisSession) return null;

  // A real reaction wins; otherwise the buddy perks up when it is hovered or
  // its menu is open.
  const base = MOOD_POSES[mood];
  const pose = menuOpen || (hover && mood === "IDLE") ? GREETING_POSE : base;
  const bubbleIcon = icon ?? DEFAULT_ICON[mood] ?? null;

  return (
    <div
      ref={rootRef}
      className="pointer-events-none fixed right-3 bottom-20 z-30 flex flex-col items-end gap-2 md:right-3 md:bottom-3 min-[1400px]:right-6"
    >
      <MascotMotion />

      {menuOpen && (
        <MascotMenu
          onClose={() => setMenuOpen(false)}
          onHide={() => setHiddenThisSession(true)}
        />
      )}
      <div aria-live="polite" className="contents">
        {!menuOpen && message && <SpeechBubble text={message} icon={bubbleIcon} />}
      </div>

      <button
        type="button"
        aria-expanded={menuOpen}
        aria-label={`Dhananjaya's learning buddy, ${pose.description}. Open the quick menu`}
        onClick={() => setMenuOpen((v) => !v)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        className="pointer-events-auto relative cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-ring)"
      >
        <span
          aria-hidden
          className="absolute bottom-0 left-1/2 h-2 w-10 -translate-x-1/2 rounded-full bg-black/10 blur-[2px]"
        />
        <MascotFigure
          key={`${menuOpen ? "menu" : mood}`}
          pose={pose}
          className={`relative block h-16 w-auto select-none min-[1400px]:h-28 mascot-${pose.motion}`}
        />
      </button>
    </div>
  );
}

/* ----------------------------------------------------------------- */
/* Speech bubble                                                     */
/* ----------------------------------------------------------------- */

const ICONS: Record<MascotBubbleIcon, typeof Bell> = {
  bell: Bell,
  trophy: Trophy,
  bulb: Lightbulb,
  calendar: CalendarDays,
};

function SpeechBubble({
  text,
  icon,
}: {
  text: string;
  icon: MascotBubbleIcon | null;
}) {
  const Icon = icon ? ICONS[icon] : null;
  return (
    <div className="pointer-events-auto relative mr-1 flex max-w-64 items-start gap-2.5 rounded-2xl border border-(--color-border) bg-(--color-card) px-3.5 py-2.5 text-sm leading-snug text-(--color-foreground) shadow-lg">
      {Icon && (
        <span
          aria-hidden
          className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-(--color-primary)/10 text-(--color-primary)"
        >
          <Icon className="h-4 w-4" />
        </span>
      )}
      <span>{text}</span>
      <span
        aria-hidden
        className="absolute -bottom-1.5 right-10 h-3 w-3 rotate-45 border-r border-b border-(--color-border) bg-(--color-card)"
      />
    </div>
  );
}
