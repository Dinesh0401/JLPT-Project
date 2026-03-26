from __future__ import annotations

import argparse
from dataclasses import asdict, dataclass
from datetime import datetime
import json
from pathlib import Path
import re
import sqlite3
from typing import Iterable

from pypdf import PdfReader


LESSON_HEADER_RE = re.compile(r"Lesson\s+(\d+)")
ASCII_START_RE = re.compile(r"(?=[A-Za-z\[])")
KANJI_RE = re.compile(r"[\u4e00-\u9fff]")


@dataclass
class VocabEntry:
    lesson: int
    word: str
    reading: str
    meaning_en: str
    source_text: str


def clean_line(line: str) -> str:
    line = line.strip()
    line = re.sub(r"\s+", " ", line)
    return line


def is_noise(line: str) -> bool:
    if not line:
        return True
    if re.fullmatch(r"\d+", line):
        return True
    if re.fullmatch(r"\d+\s+Lesson\s+\d+", line):
        return True
    if line.startswith("II. Translation") or line.startswith("Sentence Patterns"):
        return True
    if line.startswith("ʪ") or line.startswith("Ⅲ.") or line.startswith("Conversation"):
        return True
    return False


def split_japanese_english(line: str) -> tuple[str, str] | None:
    match = ASCII_START_RE.search(line)
    if not match:
        return None
    idx = match.start()
    jp = clean_line(line[:idx])
    en = clean_line(line[idx:])
    if not jp or not en:
        return None
    return jp, en


def parse_word_and_reading(japanese_part: str) -> tuple[str, str]:
    tokens = japanese_part.split()
    first_kanji_index = next((idx for idx, token in enumerate(tokens) if KANJI_RE.search(token)), -1)
    if first_kanji_index > 0:
        reading = " ".join(tokens[:first_kanji_index]).strip()
        word = " ".join(tokens[first_kanji_index:]).strip()
        return word or japanese_part, reading or japanese_part
    return japanese_part, japanese_part


def extract_entries(pdf_path: Path, start_page: int = 30) -> list[VocabEntry]:
    reader = PdfReader(str(pdf_path))
    entries: list[VocabEntry] = []
    current_lesson: int | None = None
    in_vocab = False

    for page_number, page in enumerate(reader.pages, start=1):
        if page_number < start_page:
            continue
        text = page.extract_text() or ""
        lines = [clean_line(line) for line in text.splitlines()]

        for raw_line in lines:
            line = clean_line(raw_line)
            lesson_match = LESSON_HEADER_RE.search(line)
            if lesson_match:
                current_lesson = int(lesson_match.group(1))
            if "I. Vocabulary" in line:
                in_vocab = True
                continue
            if "II. Translation" in line:
                in_vocab = False
                continue
            if not in_vocab or current_lesson is None or is_noise(line):
                continue

            split = split_japanese_english(line)
            if not split:
                continue
            japanese_part, meaning = split
            word, reading = parse_word_and_reading(japanese_part)
            entries.append(
                VocabEntry(
                    lesson=current_lesson,
                    word=word,
                    reading=reading,
                    meaning_en=meaning,
                    source_text=line,
                )
            )

    unique: list[VocabEntry] = []
    seen = set()
    for entry in entries:
        key = (entry.lesson, entry.word, entry.reading, entry.meaning_en)
        if key in seen:
            continue
        seen.add(key)
        unique.append(entry)
    return unique


def export_json(entries: Iterable[VocabEntry], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps([asdict(entry) for entry in entries], ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def import_sqlite(entries: Iterable[VocabEntry], db_path: Path) -> int:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    inserted = 0
    now = datetime.utcnow().isoformat()

    cur.execute(
        """
        DELETE FROM vocabulary
        WHERE part_of_speech LIKE 'lesson-%'
          AND meaning_tanglish LIKE 'Minna no Nihongo I Lesson %'
        """
    )

    for entry in entries:
        cur.execute(
            """
            SELECT id FROM vocabulary
            WHERE word = ? AND reading = ? AND meaning_en = ?
            """,
            (entry.word, entry.reading, entry.meaning_en),
        )
        if cur.fetchone():
            continue
        cur.execute(
            """
            INSERT INTO vocabulary
            (word, reading, meaning_en, meaning_tanglish, example_sentence, example_reading, example_meaning, level, audio_url, part_of_speech, created_at)
            VALUES (?, ?, ?, ?, NULL, NULL, NULL, ?, NULL, ?, ?)
            """,
            (
                entry.word,
                entry.reading,
                entry.meaning_en,
                f"Minna no Nihongo I Lesson {entry.lesson}",
                "N5",
                f"lesson-{entry.lesson}",
                now,
            ),
        )
        inserted += 1

    conn.commit()
    conn.close()
    return inserted


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract Minna no Nihongo vocabulary from a PDF.")
    parser.add_argument("--pdf", required=True, type=Path)
    parser.add_argument("--json-out", default=Path("database/minna_no_nihongo_vocabulary.json"), type=Path)
    parser.add_argument("--db", default=Path("backend/data/japanese_learning.db"), type=Path)
    parser.add_argument("--import-db", action="store_true")
    parser.add_argument("--start-page", default=30, type=int)
    args = parser.parse_args()

    entries = extract_entries(args.pdf, start_page=args.start_page)
    export_json(entries, args.json_out)
    print(f"Extracted {len(entries)} vocabulary entries into {args.json_out}")

    if args.import_db:
        inserted = import_sqlite(entries, args.db)
        print(f"Inserted {inserted} new vocabulary rows into {args.db}")


if __name__ == "__main__":
    main()
