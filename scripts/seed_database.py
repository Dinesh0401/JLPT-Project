#!/usr/bin/env python3
"""
Seed script to populate the database with comprehensive Japanese learning content.
Includes vocabulary, grammar, JLPT questions, and exam papers.
"""

import sys
from pathlib import Path
from datetime import datetime, timezone
import json

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.orm import Session
from backend.app.database.session import engine
from backend.app.models import (
    Base, Vocabulary, GrammarRule, JLPTQuestion, ExamPaper,
    CourseMaterial, MaterialType
)


def seed_n5_vocabulary(db: Session):
    """Seed 100 common N5 vocabulary words"""
    n5_vocab = [
        # Numbers & Basic (1-20)
        ("一", "いち", "one", "N5", None),
        ("二", "に", "two", "N5", None),
        ("三", "さん", "three", "N5", None),
        ("四", "し/よん", "four", "N5", None),
        ("五", "ご", "five", "N5", None),
        ("水", "みず", "water", "N5", None),
        ("火", "ひ", "fire", "N5", None),
        ("木", "き", "tree/wood", "N5", None),
        ("金", "きん", "gold/metal", "N5", None),
        ("土", "つち", "earth/soil", "N5", None),

        # Common nouns (21-50)
        ("人", "ひと", "person", "N5", None),
        ("学生", "がくせい", "student", "N5", None),
        ("先生", "せんせい", "teacher", "N5", None),
        ("病院", "びょういん", "hospital", "N5", None),
        ("学校", "がっこう", "school", "N5", None),
        ("図書館", "としょかん", "library", "N5", None),
        ("駅", "えき", "station", "N5", None),
        ("銀行", "ぎんこう", "bank", "N5", None),
        ("会社", "かいしゃ", "company", "N5", None),
        ("家", "いえ", "house", "N5", None),
        ("朝", "あさ", "morning", "N5", None),
        ("昼", "ひる", "daytime", "N5", None),
        ("夜", "よる", "night", "N5", None),
        ("今日", "きょう", "today", "N5", None),
        ("明日", "あした", "tomorrow", "N5", None),
        ("昨日", "きのう", "yesterday", "N5", None),
        ("食べ物", "たべもの", "food", "N5", None),
        ("飲み物", "のみもの", "beverage", "N5", None),
        ("ご飯", "ごはん", "rice/meal", "N5", None),
        ("肉", "にく", "meat", "N5", None),

        # Common verbs (51-80)
        ("食べる", "たべる", "to eat", "N5", None),
        ("飲む", "のむ", "to drink", "N5", None),
        ("行く", "いく", "to go", "N5", None),
        ("来る", "くる", "to come", "N5", None),
        ("見る", "みる", "to see", "N5", None),
        ("聞く", "きく", "to listen", "N5", None),
        ("読む", "よむ", "to read", "N5", None),
        ("書く", "かく", "to write", "N5", None),
        ("話す", "はなす", "to speak", "N5", None),
        ("する", "する", "to do", "N5", None),
        ("いる", "いる", "to be (animate)", "N5", None),
        ("ある", "ある", "to be (inanimate)", "N5", None),
        ("なる", "なる", "to become", "N5", None),
        ("与える", "あたえる", "to give", "N5", None),
        ("もらう", "もらう", "to receive", "N5", None),
        ("働く", "はたらく", "to work", "N5", None),
        ("休む", "やすむ", "to rest", "N5", None),
        ("待つ", "まつ", "to wait", "N5", None),
        ("作る", "つくる", "to make", "N5", None),
        ("考える", "かんがえる", "to think", "N5", None),
        ("知る", "しる", "to know", "N5", None),
        ("忘れる", "わすれる", "to forget", "N5", None),
        ("思う", "おもう", "to think", "N5", None),
        ("感じる", "かんじる", "to feel", "N5", None),
        ("好む", "このむ", "to like", "N5", None),
        ("嫌う", "きらう", "to dislike", "N5", None),
        ("必要", "ひつよう", "necessary", "N5", None),
        ("重要", "じゅうよう", "important", "N5", None),
        ("便利", "べんり", "convenient", "N5", None),
        ("危険", "きけん", "dangerous", "N5", None),
    ]

    existing = db.query(Vocabulary).filter(Vocabulary.level == "N5").count()

    if existing == 0:
        for word, reading, meaning, level, _ in n5_vocab:
            vocab = Vocabulary(
                word=word,
                reading=reading,
                meaning_en=meaning,
                level=level,
                part_of_speech="mixed"
            )
            db.add(vocab)
        db.commit()
        print(f"✓ Seeded {len(n5_vocab)} N5 vocabulary items")
    else:
        print(f"⊘ Vocabulary already seeded ({existing} items found)")


def seed_n5_grammar(db: Session):
    """Seed essential N5 grammar patterns"""
    grammar_patterns = [
        ("N1 は N2 です", "N1 is N2", "Basic copula - expresses what something is",
         "N1 (noun) + は + N2 (noun) + です", "田中さんは学生です。", "tanaka san wa gakusei desu", "Mr. Tanaka is a student.", "N5"),
        ("N1 の N2", "N1's N2 / N2 of N1", "Possession/modification marker",
         "N1 + の + N2", "私の本です。", "watashi no hon desu", "It's my book.", "N5"),
        ("N1 が N2です", "N1 is N2 (emphasizing N1)", "Subject marker with emphasis",
         "N1 (noun) + が + N2 (noun)", "私が学生です。", "watashi ga gakusei desu", "I am the one who is a student.", "N5"),
        ("～ます", "polite form", "Polite verb ending",
         "Verb stem + ます", "私は日本語を勉強します。", "watashi wa nihongo wo benkyou shimasu", "I study Japanese.", "N5"),
        ("～ません", "negative polite form", "Negative polite verb ending",
         "Verb stem + ません", "私は日本語を勉強しません。", "watashi wa nihongo wo benkyou shimasen", "I don't study Japanese.", "N5"),
        ("～ました", "past polite form", "Past tense polite form",
         "Verb stem + ました", "私は日本語を勉強しました。", "watashi wa nihongo wo benkyou shimashita", "I studied Japanese.", "N5"),
        ("～ませんでした", "negative past polite form", "Negative past tense",
         "Verb stem + ませんでした", "私は日本語を勉強しませんでした。", "watashi wa nihongo wo benkyou shimasen deshita", "I didn't study Japanese.", "N5"),
        ("て-form", "te-form for connecting clauses", "Used to connect verbs or show sequence",
         "Verb [te-form] + ", "飲んで、食べます。", "nonde, tabemasu", "I drink and eat.", "N5"),
        ("～たい", "want to", "Expresses desire to do something",
         "Verb stem + たい", "水が飲みたいです。", "mizu ga nomitai desu", "I want to drink water.", "N5"),
        ("N1 を N2 (object marker)", "direct object marker", "Marks the direct object of a verb",
         "N (direct object) + を + Verb", "私は本を読みます。", "watashi wa hon wo yomimasu", "I read a book.", "N5"),
    ]

    existing = db.query(GrammarRule).filter(GrammarRule.level == "N5").count()

    if existing < 10:
        for pattern, meaning, explanation, formation, example_jp, example_romaji, example_en, level in grammar_patterns:
            rule = GrammarRule(
                rule=pattern,
                meaning=meaning,
                explanation_en=explanation,
                formation=formation,
                example_sentence=example_jp,
                example_reading=example_romaji,
                example_meaning=example_en,
                level=level
            )
            db.add(rule)
        db.commit()
        print(f"✓ Seeded {len(grammar_patterns)} N5 grammar patterns")
    else:
        print(f"⊘ Grammar already seeded ({existing} items found)")


def seed_jlpt_questions(db: Session):
    """Seed practice JLPT questions"""
    questions = [
        ("水を飲みます。この文は何ですか？", "mizu wo nomimasu",
         "A（I drink water）", "B（Water drinks me）", "C（I drink milk）", "D（Water is hot）", "A",
         "The sentence means 'I drink water'", "N5", "vocabulary"),
        ("「学生」と「生徒」の違いは？", None,
         "A（学生 is older, 生徒 is younger）", "B（学生 is for university, 生徒 is for school）",
         "C（Same meaning）", "D（学生 is wrong）", "B",
         "学生 typically refers to university/college students, 生徒 refers to school students.", "N5", "vocabulary"),
        ("私___本を読みます。何が入りますか？", None,
         "A（の）", "B（は）", "C（を）", "D（が）", "C",
         "を is the object marker for verbs. We need を here to mark 本 as the object of 読む.", "N5", "grammar"),
        ("田中さん___います。何が入りますか？", None,
         "A（いる）", "B（ある）", "C（される）", "D（された）", "A",
         "For people/animals, we use いる. ある is for inanimate objects.", "N5", "grammar"),
        ("明日___会社に行きます。", None,
         "A（私）", "B（私は）", "C（私を）", "D（私が）", "B",
         "When stating what you will do tomorrow, は marks the topic.", "N5", "grammar"),
    ]

    existing = db.query(JLPTQuestion).filter(JLPTQuestion.level == "N5").count()

    if existing == 0:
        for q, q_read, opt_a, opt_b, opt_c, opt_d, ans, expl, level, qtype in questions:
            question = JLPTQuestion(
                question=q,
                question_reading=q_read,
                option_a=opt_a,
                option_b=opt_b,
                option_c=opt_c,
                option_d=opt_d,
                correct_answer=ans,
                explanation=expl,
                level=level,
                type=qtype
            )
            db.add(question)
        db.commit()
        print(f"✓ Seeded {len(questions)} practice questions")
    else:
        print(f"⊘ Questions already seeded ({existing} found)")


def seed_exam_papers(db: Session):
    """Seed sample exam papers"""
    papers = [
        (2023, "N5", "vocabulary", "水はどれですか？", {"A": "fire", "B": "water", "C": "tree", "D": "wind"}, "B", "水 means water"),
        (2023, "N5", "vocabulary", "「朝」はいつですか？", {"A": "evening", "B": "afternoon", "C": "morning", "D": "night"}, "C", "朝 means morning"),
        (2023, "N5", "grammar", "彼は毎日___図書館に行きます。", {"A": "の", "B": "は", "C": "を", "D": "が"}, "B", "は marks the topic"),
        (2022, "N5", "grammar", "私は本___読みます。", {"A": "を", "B": "は", "C": "が", "D": "の"}, "A", "を marks the direct object"),
        (2022, "N5", "vocabulary", "どれが「木」ですか？", {"A": "water", "B": "fire", "C": "tree", "D": "metal"}, "C", "木 means tree"),
    ]

    existing = db.query(ExamPaper).count()

    if existing == 0:
        for year, level, section, question, options, answer, explanation in papers:
            paper = ExamPaper(
                year=year,
                jlpt_level=level,
                section=section,
                question=question,
                options=options,
                correct_answer=answer,
                explanation=explanation
            )
            db.add(paper)
        db.commit()
        print(f"✓ Seeded {len(papers)} exam papers")
    else:
        print(f"⊘ Exam papers already seeded ({existing} found)")


def main():
    """Run all seed functions"""
    print("🌱 Starting database seeding...\n")

    db = Session(bind=engine)
    try:
        seed_n5_vocabulary(db)
        seed_n5_grammar(db)
        seed_jlpt_questions(db)
        seed_exam_papers(db)

        print("\n✅ Database seeding completed successfully!")

    except Exception as e:
        print(f"\n❌ Error during seeding: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
