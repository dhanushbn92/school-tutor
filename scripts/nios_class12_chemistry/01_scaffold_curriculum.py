"""Scaffold NIOS Class 12 (Senior Secondary) Chemistry (313): create the
Subject, Book, and all 32 Chapter rows (titles only).

Idempotent: re-running skips rows that already exist by natural key.
Once the chapter scaffold is in place, content for any chapter can be
loaded via the content-bundle ingester:

    PYTHONPATH=. .venv/Scripts/python.exe -m scripts.ingest_content_bundle \\
        scripts/nios_class12_chemistry/data/bundle_ch1_atoms_molecules_chemical_arithmetic.json

Source: NIOS Senior Secondary Chemistry (313) course page, 32 lessons. The page
lists the lessons without module headings, so none are recorded here.

Run:
    PYTHONPATH=. .venv/Scripts/python.exe -m scripts.nios_class12_chemistry.01_scaffold_curriculum
"""

from __future__ import annotations

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.curriculum import Book, Chapter, SchoolClass, Subject


BOARD = "NIOS"
CLASS_LEVEL = 12
SUBJECT_NAME = "Chemistry"
SUBJECT_LANGUAGE = "en"
BOOK_TITLE = "NIOS Senior Secondary Chemistry"
BOOK_NCERT_CODE = "nios-sr-chemistry"
BOOK_ACADEMIC_YEAR = "2026-27"
BOOK_SOURCE_URL = (
    "https://www.nios.ac.in/online-course-material/sr-secondary-courses/"
    "chemistry-(313).aspx"
)

# 32 lessons of NIOS Senior Secondary Chemistry (313), numbered as on the course page.
CHAPTERS: list[tuple[int, str]] = [
    (1, "Atoms, Molecules and Chemical Arithmetic"),
    (2, "Atomic Structure"),
    (3, "Periodic Table and Periodicity in Properties"),
    (4, "Chemical Bonding"),
    (5, "The Gaseous State and Liquid State"),
    (6, "The Solid State"),
    (7, "Solutions"),
    (8, "Colloids"),
    (9, "Chemical Thermodynamics"),
    (10, "Spontaneity of Chemical Reactions"),
    (11, "Chemical Equilibrium"),
    (12, "Ionic Equilibrium"),
    (13, "Electrochemistry"),
    (14, "Chemical Kinetics"),
    (15, "Adsorption and Catalysis"),
    (16, "Occurrence and Extraction of Metals"),
    (17, "Hydrogen and s-Block Elements"),
    (18, "General Characteristics of the p-block Elements"),
    (19, "p-block Elements and their Compounds - I"),
    (20, "p-block Elements and their Compounds - II"),
    (21, "d-Block and f-Block Elements"),
    (22, "Coordination Compounds"),
    (23, "Nomenclature and General Principles"),
    (24, "Hydrocarbons"),
    (25, "Compounds of Carbon Containing Halogens (Haloalkanes and Haloarenes)"),
    (26, "Alcohols, Phenols and Ethers"),
    (27, "Aldehydes, Ketones and Carboxylic Acids"),
    (28, "Compounds of Carbon Containing Nitrogen"),
    (29, "Biomolecules"),
    (30, "Drugs and Medicines"),
    (31, "Soaps, Detergents and Polymers"),
    (32, "Environmental Chemistry"),
]


def main() -> None:
    db = SessionLocal()
    try:
        klass = db.scalar(select(SchoolClass).where(SchoolClass.level == CLASS_LEVEL))
        if klass is None:
            raise SystemExit(f"No SchoolClass row for level={CLASS_LEVEL}.")

        subject = db.scalar(
            select(Subject)
            .where(Subject.class_id == klass.id)
            .where(Subject.name == SUBJECT_NAME)
            .where(Subject.language == SUBJECT_LANGUAGE)
            .where(Subject.board == BOARD)
        )
        if subject is None:
            subject = Subject(
                class_id=klass.id, name=SUBJECT_NAME,
                language=SUBJECT_LANGUAGE, board=BOARD,
            )
            db.add(subject); db.flush()
            print(f"[created] Subject id={subject.id}: {BOARD} class={CLASS_LEVEL} {SUBJECT_NAME}")
        else:
            print(f"[exists]  Subject id={subject.id}: {BOARD} class={CLASS_LEVEL} {SUBJECT_NAME}")

        book = db.scalar(
            select(Book)
            .where(Book.subject_id == subject.id)
            .where(Book.ncert_code == BOOK_NCERT_CODE)
            .where(Book.academic_year == BOOK_ACADEMIC_YEAR)
        )
        if book is None:
            book = Book(
                subject_id=subject.id, title=BOOK_TITLE,
                ncert_code=BOOK_NCERT_CODE, academic_year=BOOK_ACADEMIC_YEAR,
                source_url=BOOK_SOURCE_URL,
            )
            db.add(book); db.flush()
            print(f"[created] Book id={book.id}: {BOOK_TITLE}")
        else:
            print(f"[exists]  Book id={book.id}: {BOOK_TITLE}")

        existing = {
            c.chapter_number
            for c in db.scalars(select(Chapter).where(Chapter.book_id == book.id)).all()
        }
        inserted = 0
        for num, title in CHAPTERS:
            if num in existing:
                continue
            db.add(Chapter(book_id=book.id, chapter_number=num, title=title))
            inserted += 1
        db.commit()
        print(f"[ok] chapters: inserted {inserted}, skipped {len(existing)} pre-existing (total {len(CHAPTERS)})")
    finally:
        db.close()


if __name__ == "__main__":
    main()
