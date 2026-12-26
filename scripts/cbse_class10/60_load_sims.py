"""Load hand-authored, concept-level simulations for CBSE Class 10.

Each chapter folder under scripts/cbse_class10/sims/<KEY>/ (KEY like SCI-03 or SST-HIS-02)
holds a manifest.json and the self-contained HTML files it lists:

    [{"file": "sim1_reactivity_series.html",
      "title": "Race the metals: reactivity series",
      "description": "One line shown on the simulation card.",
      "topic_name": "Reactivity Series",        # must match a topic of the chapter
      "interaction": "sorter", "kind": "interactive"}]

The chapter is found through scripts/cbse_class10/data/chapters.json (book + chapter number).
Idempotent: a simulation with the same title on the same chapter is replaced, not duplicated.

Run (repo root):
    PYTHONPATH=. .venv/Scripts/python.exe -m scripts.cbse_class10.60_load_sims [--only SCI-03 SCI-04] [--dry-run]
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.curriculum import Book, Chapter, SchoolClass, Subject, Topic
from app.models.generation import GeneratedContent, GeneratedContentStatus, GeneratedContentType
from app.models.school import User, UserRole
from app.services.artifact_store import get_artifact_store
from scripts.validate_sim_html import check as check_html

HERE = Path(__file__).parent
SIMS_DIR = HERE / "sims"
ACADEMIC_YEAR = "2026-27"
ADMIN_EMAIL = "platform.team@anaadi.org"


def _slug(text: str) -> str:
    return "".join(ch if ch.isalnum() else "-" for ch in text.lower()).strip("-")[:60]


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", nargs="*", help="Chapter keys to load, e.g. SCI-03 MAT-05. Default: every folder.")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    chapters = {c["key"]: c for c in json.loads((HERE / "data" / "chapters.json").read_text(encoding="utf-8"))}
    folders = sorted(p for p in SIMS_DIR.iterdir() if p.is_dir() and (p / "manifest.json").exists())
    if args.only:
        folders = [p for p in folders if p.name in set(args.only)]

    problems = 0
    with SessionLocal() as db:
        admin = db.scalar(select(User).where(User.email == ADMIN_EMAIL, User.role == UserRole.PLATFORM_ADMIN))
        if admin is None:
            raise SystemExit(f"Platform admin {ADMIN_EMAIL} not found.")
        store = get_artifact_store()

        for folder in folders:
            key = folder.name
            info = chapters.get(key)
            if info is None:
                print(f"[skip] {key}: not in data/chapters.json")
                problems += 1
                continue
            chapter = db.scalar(
                select(Chapter)
                .join(Book, Book.id == Chapter.book_id)
                .join(Subject, Subject.id == Book.subject_id)
                .join(SchoolClass, SchoolClass.id == Subject.class_id)
                .where(Subject.board == "CBSE", SchoolClass.level == 10, Subject.name == info["subject"],
                       Book.title == info["book_title"], Chapter.chapter_number == info["chapter_number"])
            )
            if chapter is None:
                print(f"[skip] {key}: chapter not found in the database")
                problems += 1
                continue
            book = db.get(Book, chapter.book_id)
            subject = db.get(Subject, book.subject_id)
            klass = db.get(SchoolClass, subject.class_id)
            topics = {t.name: t.id for t in db.scalars(select(Topic).where(Topic.chapter_id == chapter.id))}

            manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
            loaded = 0
            for entry in manifest:
                path = folder / entry["file"]
                errs = check_html(path)
                if errs:
                    print(f"[FAIL] {key}/{entry['file']}: {'; '.join(errs)}")
                    problems += 1
                    continue
                topic_id = topics.get(entry.get("topic_name"))
                if entry.get("topic_name") and topic_id is None:
                    print(f"[warn] {key}/{entry['file']}: topic {entry['topic_name']!r} not found, saved without a topic")
                if args.dry_run:
                    loaded += 1
                    continue

                title = entry["title"]
                existing = db.scalars(
                    select(GeneratedContent).where(
                        GeneratedContent.content_type == GeneratedContentType.SIMULATION,
                        GeneratedContent.chapter_id == chapter.id,
                        GeneratedContent.title == title,
                    )
                ).all()
                for row in existing:
                    db.delete(row)
                db.flush()

                row = GeneratedContent(
                    content_type=GeneratedContentType.SIMULATION,
                    status=GeneratedContentStatus.APPROVED,
                    cache_key=f"simulation:cbse10:{chapter.id}:{_slug(title)}",
                    academic_year=ACADEMIC_YEAR,
                    class_level=klass.level,
                    subject_id=subject.id,
                    chapter_id=chapter.id,
                    topic_id=topic_id,
                    title=title,
                    output_json={
                        "kind": entry.get("kind", "interactive"),
                        "interaction": entry.get("interaction"),
                        "title": title,
                        "description": entry.get("description", ""),
                        "template": "custom",
                    },
                    llm_provider="claude-author",
                    llm_model="claude",
                    request_options={},
                    created_by_id=admin.id,
                    published_at=datetime.now(timezone.utc),
                    published_by_id=admin.id,
                )
                db.add(row)
                db.flush()
                row.artifact_url = store.save(content_id=row.id, extension="html", data=path.read_bytes())
                loaded += 1
            if not args.dry_run:
                db.commit()
            print(f"[{'dry-run' if args.dry_run else 'ok'}] {key} ({info['chapter_title']}): {loaded}/{len(manifest)} simulations")

    raise SystemExit(1 if problems else 0)


if __name__ == "__main__":
    main()
