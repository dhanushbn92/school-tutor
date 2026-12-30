import type { Catalogue, CatalogueChapter, CatalogueCountKey, CatalogueSubject } from "./types";

/** Every kind of material, in the order the pages show it. */
export const MATERIALS: { key: CatalogueCountKey; one: string; many: string }[] = [
  { key: "questions", one: "question", many: "questions" },
  { key: "videos", one: "video", many: "videos" },
  { key: "simulations", one: "simulation", many: "simulations" },
  { key: "worksheets", one: "worksheet", many: "worksheets" },
  { key: "summaries", one: "summary", many: "summaries" },
  { key: "topics", one: "topic", many: "topics" },
  { key: "visuals", one: "visual", many: "visuals" },
  { key: "lesson_plans", one: "lesson plan", many: "lesson plans" },
  { key: "activities", one: "activity", many: "activities" },
  { key: "slides", one: "slide deck", many: "slide decks" },
  { key: "extra_reading", one: "extra reading", many: "extra readings" },
];

const number = new Intl.NumberFormat("en-IN");
export const formatCount = (n: number) => number.format(n);

export const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Ready means a learner can practise it. A summary alone is not enough. */
export const isReady = (c: CatalogueChapter) => (c.counts.questions ?? 0) > 0;

/** Topic names alone are only an outline, so the chapter still counts as empty. */
export const isEmpty = (c: CatalogueChapter) => Object.keys(c.counts).every((key) => key === "topics");

export const chaptersOf = (s: CatalogueSubject) => s.books.flatMap((b) => b.chapters);

export function totalOf(chapters: CatalogueChapter[], key: CatalogueCountKey) {
  return chapters.reduce((sum, c) => sum + (c.counts[key] ?? 0), 0);
}

/** "12 chapters", or "5 of 12 chapters ready" while some are still empty. */
export function chapterSummary(chapters: CatalogueChapter[]) {
  const ready = chapters.filter(isReady).length;
  if (ready < chapters.length) return `${ready} of ${chapters.length} chapters ready`;
  return `${ready} ${ready === 1 ? "chapter" : "chapters"}`;
}

/** Boards, then their classes, then the subjects of each class, as the API sorts them. */
export function byBoard(catalogue: Catalogue) {
  const boards = new Map<string, Map<number, CatalogueSubject[]>>();
  for (const s of catalogue.subjects) {
    const classes = boards.get(s.board) ?? new Map<number, CatalogueSubject[]>();
    boards.set(s.board, classes);
    classes.set(s.class_level, [...(classes.get(s.class_level) ?? []), s]);
  }
  return [...boards].map(([board, classes]) => ({
    board,
    classes: [...classes].map(([level, subjects]) => ({ level, subjects })),
  }));
}
