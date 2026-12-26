import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPercent(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined) return "—";
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatMarks(
  awarded: number | null | undefined,
  max: number | null | undefined,
): string {
  if (awarded === null || awarded === undefined) return "—";
  if (max === null || max === undefined) return `${awarded}`;
  return `${awarded}/${max}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

/** Self-started quizzes are named "Quiz · Ch 3 Title"; show that in plain words. */
export function quizTitle(title: string): string {
  return title.replace(/^(?:Voice )?Quiz\s*·\s*Ch\.?\s*(\d+)\s*[.:]?\s*/i, "Chapter $1: ");
}
