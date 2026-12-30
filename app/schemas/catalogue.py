from pydantic import BaseModel


class CatalogueChapter(BaseModel):
    """One chapter and how much of each kind of material it has.

    ``counts`` only holds the kinds the chapter has, so an empty chapter is ``{}``.
    """

    number: int
    title: str
    counts: dict[str, int]


class CatalogueBook(BaseModel):
    title: str
    chapters: list[CatalogueChapter]


class CatalogueSubject(BaseModel):
    id: int
    name: str
    board: str
    class_level: int
    books: list[CatalogueBook]


class CatalogueRead(BaseModel):
    subjects: list[CatalogueSubject]
