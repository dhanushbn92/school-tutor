import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { CatalogueError, CatalogueFrame, CatalogueLoading } from "@/components/catalogue/CatalogueFrame";
import { SubjectMark } from "@/components/SubjectCover";
import { byBoard, chapterSummary, chaptersOf, formatCount, isReady, totalOf } from "@/lib/catalogue";
import { useCatalogue } from "@/lib/queries";
import { subjectTheme, subjectVar } from "@/lib/subjectTheme";
import type { Catalogue, CatalogueSubject } from "@/lib/types";

/** Public list of the boards, classes and subjects on the platform today. */
export function CataloguePage() {
  const catalogueQ = useCatalogue();
  return (
    <CatalogueFrame>
      {catalogueQ.data ? (
        <Boards catalogue={catalogueQ.data} />
      ) : catalogueQ.isError ? (
        <CatalogueError onRetry={() => void catalogueQ.refetch()} />
      ) : (
        <CatalogueLoading />
      )}
    </CatalogueFrame>
  );
}

function Boards({ catalogue }: { catalogue: Catalogue }) {
  const chapters = catalogue.subjects.flatMap(chaptersOf);
  return (
    <>
      <h1 className="text-3xl font-extrabold">What is inside today</h1>
      <p className="mt-2 max-w-[52rem] text-lg text-(--color-muted-foreground)">
        {formatCount(chapters.filter(isReady).length)} chapters ready to practise, with {formatCount(totalOf(chapters, "questions"))}{" "}
        questions, {formatCount(totalOf(chapters, "videos"))} videos and{" "}
        {formatCount(totalOf(chapters, "simulations"))} simulations. Choose a subject to
        see what each chapter has.
      </p>
      <div className="mt-7 grid items-start gap-x-12 gap-y-12 lg:grid-cols-2">
        {byBoard(catalogue).map(({ board, classes }) => (
          <section key={board} aria-label={board}>
            <h2 className="border-b-2 border-(--color-foreground) pb-1.5 text-2xl font-extrabold">{board}</h2>
            {classes.map(({ level, subjects }) => (
              <section key={level} aria-label={`${board} Class ${level}`} className="mt-5">
                <h3 className="text-lg font-bold">Class {level}</h3>
                <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {subjects.map((s) => (
                    <SubjectLink key={s.id} subject={s} />
                  ))}
                </ul>
              </section>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}

function SubjectLink({ subject }: { subject: CatalogueSubject }) {
  return (
    <li>
      <Link
        to={`/inside/${subject.id}`}
        style={{ "--tile": subjectVar(subjectTheme(subject.name)) } as CSSProperties}
        className="flex h-full items-center gap-3 rounded-xl bg-[color-mix(in_oklab,var(--tile)_8%,white)] p-2.5 pr-3 transition-colors hover:bg-[color-mix(in_oklab,var(--tile)_16%,white)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--color-ring)"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-(--tile) text-white">
          <SubjectMark name={subject.name} className="text-2xl" />
        </span>
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block font-display font-bold text-(--tile)">{subject.name}</span>
          <span className="block text-sm text-(--color-muted-foreground)">{chapterSummary(chaptersOf(subject))}</span>
        </span>
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-(--tile)" />
      </Link>
    </li>
  );
}
