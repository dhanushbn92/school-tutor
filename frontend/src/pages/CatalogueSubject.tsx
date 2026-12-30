import type { CSSProperties } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { CatalogueError, CatalogueFrame, CatalogueLoading } from "@/components/catalogue/CatalogueFrame";
import { SubjectMark } from "@/components/SubjectCover";
import {
  MATERIALS,
  capitalise,
  chapterSummary,
  chaptersOf,
  formatCount,
  isEmpty,
  totalOf,
} from "@/lib/catalogue";
import { useCatalogue } from "@/lib/queries";
import { subjectTheme, subjectVar } from "@/lib/subjectTheme";
import type { CatalogueChapter, CatalogueSubject } from "@/lib/types";

/** One subject, chapter by chapter, with how much of everything each one has. */
export function CatalogueSubjectPage() {
  const { subjectId } = useParams();
  const catalogueQ = useCatalogue();
  const subject = catalogueQ.data?.subjects.find((s) => String(s.id) === subjectId);
  return (
    <CatalogueFrame>
      <Link
        to="/inside"
        className="mb-3 inline-flex min-h-11 items-center gap-2 rounded font-semibold underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-(--color-ring)"
      >
        <ArrowLeft aria-hidden className="h-5 w-5" />
        All boards and subjects
      </Link>
      {subject ? (
        <SubjectDetail subject={subject} />
      ) : catalogueQ.data ? (
        <h1 className="py-6 text-2xl font-bold">This subject is not on the list</h1>
      ) : catalogueQ.isError ? (
        <CatalogueError onRetry={() => void catalogueQ.refetch()} />
      ) : (
        <CatalogueLoading />
      )}
    </CatalogueFrame>
  );
}

type Material = (typeof MATERIALS)[number];

function SubjectDetail({ subject }: { subject: CatalogueSubject }) {
  const chapters = chaptersOf(subject);
  const materials = MATERIALS.filter((m) => totalOf(chapters, m.key) > 0);
  return (
    <div style={{ "--tile": subjectVar(subjectTheme(subject.name)) } as CSSProperties}>
      <div className="rounded-2xl bg-[color-mix(in_oklab,var(--tile)_9%,white)] p-4 sm:p-5">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-(--tile) text-white">
            <SubjectMark name={subject.name} className="text-4xl" />
          </span>
          <div>
            <h1 className="text-3xl font-extrabold leading-tight text-(--tile)">{subject.name}</h1>
            <p>
              {subject.board} Class {subject.class_level}, {chapterSummary(chapters)}
            </p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-x-4 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-9">
          {materials.map((m) => {
            const total = totalOf(chapters, m.key);
            return (
              <div key={m.key} className="flex flex-col-reverse">
                <dt className="text-sm">{capitalise(total === 1 ? m.one : m.many)}</dt>
                <dd className="font-display text-2xl font-bold leading-tight tabular-nums">{formatCount(total)}</dd>
              </div>
            );
          })}
        </dl>
      </div>
      {subject.books.map((book) => (
        <section key={book.title} aria-label={book.title} className="mt-8">
          {subject.books.length > 1 && <h2 className="mb-2 text-xl font-bold">{book.title}</h2>}
          <ChapterTable chapters={book.chapters} materials={materials} caption={`${subject.name}: ${book.title}`} />
          <ChapterList chapters={book.chapters} materials={materials} />
        </section>
      ))}
    </div>
  );
}

/** Some books in the library have no proper titles yet, only "Chapter 5". */
function ChapterName({ chapter }: { chapter: CatalogueChapter }) {
  return /^chapter \d+$/i.test(chapter.title) ? chapter.title : `${chapter.number}. ${chapter.title}`;
}

function ChapterTable({
  chapters,
  materials,
  caption,
}: {
  chapters: CatalogueChapter[];
  materials: Material[];
  caption: string;
}) {
  return (
    <table className="hidden w-full border-collapse xl:table">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b-2 border-(--tile) align-bottom text-sm">
          <th scope="col" className="py-2 pl-3 pr-4 text-left font-bold">
            Chapter
          </th>
          {materials.map((m) => (
            <th key={m.key} scope="col" className="w-[6.4rem] px-2 py-2 text-right font-bold last:pr-3">
              {capitalise(m.many)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {chapters.map((c) => (
          <tr
            key={c.number}
            className="border-b border-(--color-border) hover:bg-[color-mix(in_oklab,var(--tile)_6%,white)]"
          >
            <th
              scope="row"
              className={
                !isEmpty(c)
                  ? "py-2.5 pl-3 pr-4 text-left font-semibold leading-snug"
                  : "py-2.5 pl-3 pr-4 text-left font-normal leading-snug text-(--color-muted-foreground)"
              }
            >
              <ChapterName chapter={c} />
            </th>
            {!isEmpty(c) ? (
              materials.map((m) => (
                <td key={m.key} className="px-2 py-2.5 text-right tabular-nums last:pr-3">
                  {c.counts[m.key] ? (
                    formatCount(c.counts[m.key]!)
                  ) : (
                    <span className="text-(--color-muted-foreground)">0</span>
                  )}
                </td>
              ))
            ) : (
              <td colSpan={materials.length} className="px-2 py-2.5 pr-3 text-right text-(--color-muted-foreground)">
                Nothing added yet
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The same facts for narrow screens, where a wide table would not fit. */
function ChapterList({ chapters, materials }: { chapters: CatalogueChapter[]; materials: Material[] }) {
  return (
    <ul className="border-t-2 border-(--tile) xl:hidden">
      {chapters.map((c) => (
        <li key={c.number} className="border-b border-(--color-border) py-3">
          <p className={!isEmpty(c) ? "font-semibold leading-snug" : "leading-snug text-(--color-muted-foreground)"}>
            <ChapterName chapter={c} />
          </p>
          <p className="mt-0.5 text-(--color-muted-foreground)">
            {!isEmpty(c)
              ? materials
                  .filter((m) => c.counts[m.key])
                  .map((m) => `${formatCount(c.counts[m.key]!)} ${c.counts[m.key] === 1 ? m.one : m.many}`)
                  .join(", ")
              : "Nothing added yet"}
          </p>
        </li>
      ))}
    </ul>
  );
}
