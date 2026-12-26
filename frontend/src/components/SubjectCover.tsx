import { Link } from "react-router-dom";
import { Target } from "@/components/Target";
import { SUBJECT_ICONS, subjectGlyph, subjectTheme, subjectVar } from "@/lib/subjectTheme";
import { cn } from "@/lib/utils";

/** The letter, sign or icon a subject is known by. */
export function SubjectMark({ name, className }: { name: string; className?: string }) {
  const glyph = subjectGlyph(name);
  if (glyph) {
    return (
      // Trimmed to the letter itself, so Latin, Devanagari and icons line up.
      <span
        aria-hidden
        className={cn("block font-display font-bold leading-none [text-box:trim-both_cap_alphabetic]", className)}
      >
        {glyph}
      </span>
    );
  }
  const Icon = SUBJECT_ICONS[subjectTheme(name)];
  return <Icon aria-hidden strokeWidth={1.75} className={cn("h-[0.85em] w-[0.85em]", className)} />;
}

/**
 * A subject as the cover of its textbook: a solid colour and the sign it is
 * known by, with where the learner is up to underneath. The whole cover is one
 * link.
 */
export function SubjectCover({
  name,
  to,
  where,
  detail,
  progress,
}: {
  name: string;
  to: string;
  where: string;
  detail?: string;
  /** Left out for staff, who have no progress of their own. */
  progress?: { mastered: number; tried: number };
}) {
  const color = subjectVar(subjectTheme(name));
  return (
    <Link
      to={to}
      className="group flex flex-col rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--color-ring)"
    >
      <span
        className="relative block h-28 overflow-hidden sm:h-36 rounded-2xl text-white"
        style={{ background: color }}
      >
        <SubjectMark
          name={name}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-[5.25rem] sm:right-5 sm:text-[7rem] transition-transform duration-300 ease-out group-hover:-translate-x-1.5"
        />
      </span>
      <span className="flex flex-col items-start gap-2 pt-3 sm:flex-row sm:gap-3 sm:pt-4">
        {progress && <Target mastered={progress.mastered} tried={progress.tried} color={color} size={44} />}
        <span className="min-w-0">
          <span className="block font-display text-xl font-bold leading-tight group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
            {name}
          </span>
          <span className="mt-0.5 block text-sm leading-snug text-(--color-muted-foreground)">{where}</span>
          {detail && (
            <span className="block text-sm leading-snug text-(--color-muted-foreground)">{detail}</span>
          )}
        </span>
      </span>
    </Link>
  );
}
