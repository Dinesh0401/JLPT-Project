"""Static LMS content configuration used by the additive learning-path APIs."""

from __future__ import annotations

from typing import Any

LEARNING_PATH_MODULES: list[dict[str, Any]] = [
    {"slug": "japanese-basics", "name": "Japanese Basics", "description": "Writing system overview, greetings, and study habits.", "category": "foundation", "estimated_minutes": 45, "lesson_ids": ["basics-1", "basics-2"]},
    {"slug": "hiragana", "name": "Hiragana", "description": "Core native syllabary with audio, animation, and quiz drills.", "category": "script", "estimated_minutes": 120, "lesson_ids": ["hiragana-grid", "hiragana-quiz"]},
    {"slug": "katakana", "name": "Katakana", "description": "Loan-word script learning with recognition and typing practice.", "category": "script", "estimated_minutes": 110, "lesson_ids": ["katakana-grid", "katakana-quiz"]},
    {"slug": "kanji-introduction", "name": "Kanji Introduction", "description": "Starter N5 kanji with readings and examples.", "category": "script", "estimated_minutes": 140, "lesson_ids": ["kanji-1", "kanji-2"]},
    {"slug": "jlpt-n5-vocabulary", "name": "JLPT N5 Vocabulary", "description": "Structured N5 vocabulary for flashcards and review.", "category": "jlpt", "estimated_minutes": 180, "lesson_ids": ["n5-vocab-core", "n5-vocab-review"]},
    {"slug": "jlpt-n5-grammar", "name": "JLPT N5 Grammar", "description": "Ordered grammar lessons with explanations and exercises.", "category": "jlpt", "estimated_minutes": 180, "lesson_ids": ["n5-grammar-1", "n5-grammar-2"]},
    {"slug": "listening-practice", "name": "Listening Practice", "description": "Short listening drills and comprehension checks.", "category": "skills", "estimated_minutes": 75, "lesson_ids": ["listening-1"]},
    {"slug": "speaking-practice", "name": "Speaking Practice", "description": "Guided repetition and speaking tasks.", "category": "skills", "estimated_minutes": 80, "lesson_ids": ["speaking-1"]},
    {"slug": "previous-year-question-papers", "name": "Previous Year Question Papers", "description": "Past-style paper practice with timer simulation.", "category": "exam", "estimated_minutes": 90, "lesson_ids": ["paper-2023"]},
    {"slug": "practice-tests", "name": "Practice Tests", "description": "Random practice engine for vocabulary, grammar, listening, and reading.", "category": "exam", "estimated_minutes": 60, "lesson_ids": ["practice-random"]},
]

HIRAGANA_ITEMS: list[dict[str, Any]] = [
    {"character": "あ", "romaji": "a", "example": "あめ", "meaning": "rain", "mnemonic": "A person opening the mouth saying ah."},
    {"character": "い", "romaji": "i", "example": "いぬ", "meaning": "dog", "mnemonic": "Two lines look like smiling eyes."},
    {"character": "う", "romaji": "u", "example": "うみ", "meaning": "sea", "mnemonic": "A curved hook catching an oo sound."},
    {"character": "え", "romaji": "e", "example": "えき", "meaning": "station", "mnemonic": "Looks like a bench at the station."},
    {"character": "お", "romaji": "o", "example": "おちゃ", "meaning": "tea", "mnemonic": "A character leaning forward saying oh!"},
    {"character": "か", "romaji": "ka", "example": "かさ", "meaning": "umbrella", "mnemonic": "A kite shape for ka."},
    {"character": "き", "romaji": "ki", "example": "き", "meaning": "tree", "mnemonic": "A tree trunk with branches."},
    {"character": "く", "romaji": "ku", "example": "くも", "meaning": "cloud", "mnemonic": "A beak saying koo."},
    {"character": "け", "romaji": "ke", "example": "けさ", "meaning": "this morning", "mnemonic": "A key hanging to the left."},
    {"character": "こ", "romaji": "ko", "example": "こえ", "meaning": "voice", "mnemonic": "Two horizontal rails for ko."},
]

KATAKANA_ITEMS: list[dict[str, Any]] = [
    {"character": "ア", "romaji": "a", "example": "アイス", "meaning": "ice cream", "mnemonic": "A sharp angle for a borrowed sound."},
    {"character": "イ", "romaji": "i", "example": "インク", "meaning": "ink", "mnemonic": "Two clean strokes like a pen nib."},
    {"character": "ウ", "romaji": "u", "example": "ウイルス", "meaning": "virus", "mnemonic": "A roof with a short tail."},
    {"character": "エ", "romaji": "e", "example": "エレベーター", "meaning": "elevator", "mnemonic": "A blocky letter E."},
    {"character": "オ", "romaji": "o", "example": "オレンジ", "meaning": "orange", "mnemonic": "An open frame for o."},
    {"character": "カ", "romaji": "ka", "example": "カメラ", "meaning": "camera", "mnemonic": "A strong corner for camera ka."},
    {"character": "キ", "romaji": "ki", "example": "キロ", "meaning": "kilo", "mnemonic": "Three straight strokes for ki."},
    {"character": "ク", "romaji": "ku", "example": "クラス", "meaning": "class", "mnemonic": "A quick hook for ku."},
    {"character": "ケ", "romaji": "ke", "example": "ケーキ", "meaning": "cake", "mnemonic": "A key-like form for ke."},
    {"character": "コ", "romaji": "ko", "example": "コート", "meaning": "coat", "mnemonic": "Two rails for ko."},
]

KANJI_ITEMS: list[dict[str, Any]] = [
    {"kanji": "日", "meaning": "sun / day", "onyomi": "nichi, jitsu", "kunyomi": "hi, bi, ka", "examples": [{"word": "日本", "meaning": "Japan"}, {"word": "日曜日", "meaning": "Sunday"}]},
    {"kanji": "人", "meaning": "person", "onyomi": "jin, nin", "kunyomi": "hito", "examples": [{"word": "日本人", "meaning": "Japanese person"}, {"word": "三人", "meaning": "three people"}]},
    {"kanji": "学", "meaning": "study", "onyomi": "gaku", "kunyomi": "mana-bu", "examples": [{"word": "学生", "meaning": "student"}, {"word": "学校", "meaning": "school"}]},
    {"kanji": "山", "meaning": "mountain", "onyomi": "san", "kunyomi": "yama", "examples": [{"word": "富士山", "meaning": "Mt. Fuji"}, {"word": "山道", "meaning": "mountain path"}]},
]

VISUAL_MEMORY_ITEMS: list[dict[str, Any]] = [
    {"character": "あ", "title": "Open-mouth Ah", "memory_hint": "Imagine a person opening their mouth wide saying ah.", "image": "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80", "animation_caption": "Mouth opens, voice starts, character appears.", "youtube_id": "M7lc1UVf-VE"},
    {"character": "カ", "title": "Camera Corner", "memory_hint": "カ looks like the corner edge of a camera body.", "image": "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80", "animation_caption": "A camera frame snaps into the shape of カ."},
]

GRAMMAR_LESSONS: list[dict[str, Any]] = [
    {"id": 1, "lesson_number": 1, "pattern": "N1 は N2 です", "meaning": "N1 is N2", "example": "わたし は がくせい です。", "explanation": "Use は to mark the topic and です for polite statements.", "exercises": [{"prompt": "Translate: I am a teacher", "answer": "わたし は せんせい です"}, {"prompt": "Fill the particle: これ __ ほん です", "answer": "は"}]},
    {"id": 2, "lesson_number": 2, "pattern": "N1 の N2", "meaning": "N2 of N1 / possession", "example": "ともだち の ほん です。", "explanation": "の links two nouns and shows possession or relationship.", "exercises": [{"prompt": "Translate: teacher's book", "answer": "せんせい の ほん"}, {"prompt": "Fill the particle: にほん __ くるま", "answer": "の"}]},
]
