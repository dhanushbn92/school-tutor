import { useState } from "react";
import { HeartHandshake, X } from "lucide-react";
import { useDismissEncouragement, useMyEncouragements } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

/**
 * Notes a parent has sent, on the learner home page. The newest one shows as a
 * single quiet line; older ones open underneath. Dismissing a note only takes
 * it off this page, the parent still sees it in their own list. Renders
 * nothing when there are no notes.
 */
export function FamilyNotesCard() {
  const notesQ = useMyEncouragements();
  const dismiss = useDismissEncouragement();
  const [showAll, setShowAll] = useState(false);

  const notes = notesQ.data ?? [];
  if (notes.length === 0) return null;
  const shown = showAll ? notes : notes.slice(0, 1);

  return (
    <section aria-label="Notes from family" className="rounded-2xl bg-(--color-muted) px-5 py-4">
      <ul className="space-y-3">
        {shown.map((n) => (
          <li key={n.id} className="flex items-start gap-3">
            <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-(--color-primary)" aria-hidden />
            <p className="min-w-0 flex-1 whitespace-pre-line leading-snug">
              {n.message}{" "}
              <span className="text-sm text-(--color-muted-foreground)">
                From your family, {formatDate(n.sent_at)}
              </span>
            </p>
            <button
              type="button"
              aria-label="Dismiss this note"
              onClick={() => dismiss.mutate(n.id)}
              disabled={dismiss.isPending}
              className="-m-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-(--color-muted-foreground) hover:bg-(--color-border) hover:text-(--color-foreground) focus-visible:outline-2 focus-visible:outline-(--color-ring)"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {notes.length > 1 && (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((v) => !v)}
          className="ml-8 mt-1 rounded text-sm font-semibold text-(--color-primary) hover:underline focus-visible:outline-2 focus-visible:outline-(--color-ring)"
        >
          {showAll ? "Show the newest only" : `Show ${notes.length - 1} more`}
        </button>
      )}
    </section>
  );
}
