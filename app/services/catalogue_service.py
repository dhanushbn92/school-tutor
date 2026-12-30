"""What the platform holds today: boards, classes, subjects and, for every
chapter, how many questions, videos, simulations and so on a user can open.

The page that shows this is public, so two rules apply here:

* only counts, names and chapter titles leave this module, never the material;
* the result is kept in memory for a few minutes, so visitors who are not
  signed in cannot make the database count every question on each request.
"""

import time
from collections import defaultdict
from threading import Lock

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.chapter_video import ChapterVideo
from app.models.curriculum import Book, Chapter, SchoolClass, Subject, Topic
from app.models.generation import (
    GeneratedContent,
    GeneratedContentStatus,
    GeneratedContentType,
)
from app.models.question import Question, QuestionStatus
from app.schemas.catalogue import (
    CatalogueBook,
    CatalogueChapter,
    CatalogueRead,
    CatalogueSubject,
)

CACHE_SECONDS = 600

# Content types that have a tab on the chapter page. Quizzes are left out: their
# questions are already counted in the question bank.
_CONTENT_KEYS = {
    GeneratedContentType.SIMULATION: "simulations",
    GeneratedContentType.WORKSHEET: "worksheets",
    GeneratedContentType.CHAPTER_SUMMARY: "summaries",
    GeneratedContentType.DIAGRAM: "visuals",
    GeneratedContentType.FLOW_DIAGRAM: "visuals",
    GeneratedContentType.LESSON_PLAN: "lesson_plans",
    GeneratedContentType.CLASSROOM_ACTIVITY: "activities",
    GeneratedContentType.PPT: "slides",
    GeneratedContentType.EXTRA_CONTENT: "extra_reading",
}

_lock = Lock()
_cached: tuple[float, CatalogueRead] | None = None


def clear_cache() -> None:
    global _cached
    _cached = None


def get_catalogue(db: Session) -> CatalogueRead:
    """The catalogue, counted again at most once every ``CACHE_SECONDS``."""
    global _cached
    with _lock:
        if _cached is not None and time.monotonic() - _cached[0] < CACHE_SECONDS:
            return _cached[1]
        catalogue = build_catalogue(db)
        _cached = (time.monotonic(), catalogue)
        return catalogue


def _chapter_counts(db: Session) -> dict[int, dict[str, int]]:
    counts: dict[int, dict[str, int]] = defaultdict(lambda: defaultdict(int))

    def add(key: str, stmt) -> None:
        for chapter_id, n in db.execute(stmt):
            counts[chapter_id][key] += n

    add(
        "questions",
        select(Question.chapter_id, func.count())
        .where(Question.status == QuestionStatus.APPROVED)
        .group_by(Question.chapter_id),
    )
    add(
        "videos",
        select(ChapterVideo.chapter_id, func.count())
        .where(ChapterVideo.is_published.is_(True))
        .group_by(ChapterVideo.chapter_id),
    )
    add("topics", select(Topic.chapter_id, func.count()).group_by(Topic.chapter_id))

    content = (
        select(GeneratedContent.chapter_id, GeneratedContent.content_type, func.count())
        .where(
            GeneratedContent.status == GeneratedContentStatus.APPROVED,
            GeneratedContent.chapter_id.is_not(None),
            GeneratedContent.content_type.in_(_CONTENT_KEYS),
        )
        .group_by(GeneratedContent.chapter_id, GeneratedContent.content_type)
    )
    for chapter_id, content_type, n in db.execute(content):
        counts[chapter_id][_CONTENT_KEYS[content_type]] += n
    return counts


def _has_material(counts: dict[str, int]) -> bool:
    """Topic names alone are only an outline; there is nothing to practise yet."""
    return any(key != "topics" for key in counts)


def build_catalogue(db: Session) -> CatalogueRead:
    counts = _chapter_counts(db)
    rows = db.execute(
        select(
            Subject.id,
            Subject.name,
            Subject.board,
            SchoolClass.level,
            Book.id,
            Book.title,
            Chapter.id,
            Chapter.chapter_number,
            Chapter.title,
        )
        .join(SchoolClass, Subject.class_id == SchoolClass.id)
        .join(Book, Book.subject_id == Subject.id)
        .join(Chapter, Chapter.book_id == Book.id)
        .order_by(
            Subject.board, SchoolClass.level, Subject.name, Subject.id, Book.id, Chapter.chapter_number
        )
    )

    subjects: dict[int, CatalogueSubject] = {}
    books: dict[int, CatalogueBook] = {}
    for subject_id, name, board, level, book_id, book_title, chapter_id, number, title in rows:
        if subject_id not in subjects:
            subjects[subject_id] = CatalogueSubject(
                id=subject_id, name=name, board=board, class_level=level, books=[]
            )
        if book_id not in books:
            books[book_id] = CatalogueBook(title=book_title, chapters=[])
            subjects[subject_id].books.append(books[book_id])
        books[book_id].chapters.append(
            CatalogueChapter(number=number, title=title, counts=dict(counts.get(chapter_id, {})))
        )

    # A subject with nothing to open is not part of the platform yet.
    return CatalogueRead(
        subjects=[
            s
            for s in subjects.values()
            if any(_has_material(c.counts) for b in s.books for c in b.chapters)
        ]
    )
