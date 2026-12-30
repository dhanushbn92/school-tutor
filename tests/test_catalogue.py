"""GET /catalogue: open to everyone, counts only what users can really open.

Runs on a throwaway in-memory SQLite DB, never the configured one.
"""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models  # noqa: F401  (register every table on Base.metadata)
from app.api.routes import catalogue
from app.db.base import Base
from app.db.session import get_db
from app.models.chapter_video import ChapterVideo
from app.models.curriculum import Book, Chapter, SchoolClass, Subject, Topic
from app.models.generation import (
    GeneratedContent,
    GeneratedContentStatus,
    GeneratedContentType,
)
from app.models.question import Question, QuestionDifficulty, QuestionStatus, QuestionType
from app.services import catalogue_service


@pytest.fixture()
def session_factory():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    catalogue_service.clear_cache()
    yield sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    catalogue_service.clear_cache()


@pytest.fixture()
def client(session_factory):
    app = FastAPI()
    app.include_router(catalogue.router)

    def _db():
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _db
    return TestClient(app)


def _question(chapter_id, status):
    return Question(
        chapter_id=chapter_id,
        type=QuestionType.MCQ,
        difficulty=QuestionDifficulty.EASY,
        status=status,
        text="SECRET QUESTION",
        correct_answer="SECRET ANSWER",
        created_by_id=1,
    )


def _content(chapter_id, kind, status, key):
    return GeneratedContent(
        content_type=kind,
        status=status,
        cache_key=key,
        academic_year="2026-27",
        class_level=10,
        chapter_id=chapter_id,
        title=key,
    )


def _subject(db, school_class, name, chapter_titles):
    subject = Subject(class_id=school_class.id, name=name, board="CBSE")
    db.add(subject)
    db.flush()
    book = Book(subject_id=subject.id, title=f"{name} book", ncert_code=name, academic_year="2026-27")
    db.add(book)
    db.flush()
    chapters = [
        Chapter(book_id=book.id, chapter_number=i, title=t)
        for i, t in enumerate(chapter_titles, start=1)
    ]
    db.add_all(chapters)
    db.flush()
    return [c.id for c in chapters]


def _seed(session_factory):
    with session_factory() as db:
        c10 = SchoolClass(level=10, display_name="Class 10")
        db.add(c10)
        db.flush()
        full, empty = _subject(db, c10, "Science", ["Light", "Sound"])
        (outline,) = _subject(db, c10, "Computer Science", ["Python"])
        db.add_all([Topic(chapter_id=outline, name="Loops"), Topic(chapter_id=full, name="Mirrors")])
        db.add_all(
            [
                _question(full, QuestionStatus.APPROVED),
                _question(full, QuestionStatus.APPROVED),
                _question(full, QuestionStatus.DRAFT),
                _question(full, QuestionStatus.RETIRED),
                _question(empty, QuestionStatus.DRAFT),
            ]
        )
        ok, ready = GeneratedContentStatus.APPROVED, GeneratedContentStatus.READY
        kind = GeneratedContentType
        db.add_all(
            [
                _content(full, kind.SIMULATION, ok, "s1"),
                _content(full, kind.SIMULATION, ready, "s2"),
                _content(full, kind.DIAGRAM, ok, "d1"),
                _content(full, kind.FLOW_DIAGRAM, ok, "f1"),
                _content(full, kind.QUIZ, ok, "q1"),
                _content(None, kind.WORKSHEET, ok, "w1"),
            ]
        )
        for seq, published in ((1, True), (2, False)):
            db.add(
                ChapterVideo(
                    chapter_id=full,
                    sequence=seq,
                    title="v",
                    external_id=f"SECRETVIDEO{seq}",
                    is_published=published,
                )
            )
        db.commit()
        return empty


def test_counts_only_what_users_can_open_without_signing_in(client, session_factory):
    _seed(session_factory)
    res = client.get("/catalogue")
    assert res.status_code == 200
    subjects = res.json()["subjects"]

    # Computer Science only has topic names, so it is not listed.
    assert [(s["board"], s["class_level"], s["name"]) for s in subjects] == [("CBSE", 10, "Science")]
    light, sound = subjects[0]["books"][0]["chapters"]
    assert light == {
        "number": 1,
        "title": "Light",
        "counts": {"questions": 2, "videos": 1, "topics": 1, "simulations": 1, "visuals": 2},
    }
    assert sound["counts"] == {}
    assert "SECRET" not in res.text


def test_result_is_kept_so_visitors_do_not_recount(client, session_factory):
    empty = _seed(session_factory)
    first = client.get("/catalogue").json()
    with session_factory() as db:
        db.add(_question(empty, QuestionStatus.APPROVED))
        db.commit()
    assert client.get("/catalogue").json() == first
    catalogue_service.clear_cache()
    sound = client.get("/catalogue").json()["subjects"][0]["books"][0]["chapters"][1]
    assert sound["counts"] == {"questions": 1}
