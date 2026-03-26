"""
Spaced Repetition Service
Implements SM-2 (SuperMemo 2) algorithm for optimal review scheduling.
"""

from datetime import datetime, timedelta, timezone
from typing import Optional, List, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import and_

from app.models import ReviewCard, Vocabulary, User


def utc_now():
    """Get current UTC time"""
    return datetime.now(timezone.utc)


class SpacedRepetitionService:
    """Service for managing spaced repetition with SM-2 algorithm"""

    # SM-2 Algorithm Constants
    DEFAULT_EASE_FACTOR = 2.5
    MINIMUM_EASE_FACTOR = 1.3
    INITIAL_INTERVAL = 1  # 1 day for first review

    @staticmethod
    def get_or_create_review_card(
        db: Session, user_id: int, vocab_id: int
    ) -> ReviewCard:
        """Get existing review card or create new one"""
        card = db.query(ReviewCard).filter(
            and_(
                ReviewCard.user_id == user_id,
                ReviewCard.vocab_id == vocab_id
            )
        ).first()

        if not card:
            card = ReviewCard(
                user_id=user_id,
                vocab_id=vocab_id,
                next_review=utc_now(),
            )
            db.add(card)
            db.commit()
            db.refresh(card)

        return card

    @staticmethod
    def calculate_next_interval_and_ease(
        current_ease: float,
        current_interval: int,
        repetitions: int,
        quality: int,  # 0-5 scale
    ) -> Tuple[int, float]:
        """
        Calculate next interval and ease factor using SM-2 algorithm.

        Args:
            current_ease: Current ease factor (difficulty factor)
            current_interval: Current interval in days
            repetitions: Number of successful repetitions
            quality: Quality of response (0-5)
                - 0: complete blackout
                - 1: incorrect response
                - 2: incorrect but close
                - 3: correct with serious difficulty
                - 4: correct with some difficulty
                - 5: perfect response

        Returns:
            Tuple of (next_interval_days, new_ease_factor)
        """

        # SM-2 Formula: EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
        new_ease = max(
            SpacedRepetitionService.MINIMUM_EASE_FACTOR,
            current_ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
        )

        # Calculate next interval
        if quality < 3:
            # Failed - reset
            next_interval = 1
            next_reps = 0
        else:
            # Passed
            if repetitions == 0:
                next_interval = 1
            elif repetitions == 1:
                next_interval = 3
            else:
                next_interval = int(current_interval * new_ease)

            next_reps = repetitions + 1

        return next_interval, new_ease

    @staticmethod
    def record_review(
        db: Session,
        user_id: int,
        vocab_id: int,
        quality: int,  # 0-5
    ) -> ReviewCard:
        """
        Record a review attempt and update spaced repetition schedule.

        Args:
            db: Database session
            user_id: User ID
            vocab_id: Vocabulary ID
            quality: Quality of response (0-5)

        Returns:
            Updated ReviewCard
        """

        # Get or create card
        card = SpacedRepetitionService.get_or_create_review_card(
            db, user_id, vocab_id
        )

        # Calculate new interval and ease
        next_interval, new_ease = (
            SpacedRepetitionService.calculate_next_interval_and_ease(
                card.ease_factor,
                card.interval,
                card.repetitions,
                quality,
            )
        )

        # Update card
        card.last_reviewed = utc_now()
        card.quality = quality
        card.ease_factor = new_ease
        card.interval = next_interval
        card.next_review = utc_now() + timedelta(days=next_interval)

        if quality >= 3:
            # Only increment on successful reviews
            card.repetitions += 1

        db.commit()
        db.refresh(card)

        return card

    @staticmethod
    def get_due_cards(
        db: Session,
        user_id: int,
        limit: Optional[int] = None,
    ) -> List[ReviewCard]:
        """
        Get review cards that are due for review.

        Args:
            db: Database session
            user_id: User ID
            limit: Maximum number of cards to return

        Returns:
            List of due review cards
        """

        now = utc_now()
        query = db.query(ReviewCard).filter(
            and_(
                ReviewCard.user_id == user_id,
                ReviewCard.next_review <= now,
            )
        ).order_by(ReviewCard.next_review.asc())

        if limit:
            query = query.limit(limit)

        return query.all()

    @staticmethod
    def get_card_count(db: Session, user_id: int) -> dict:
        """
        Get vocabulary statistics for user.

        Returns:
            {
                'total': total cards,
                'due': cards due for review now,
                'learning': cards still learning (< 5 reps),
                'learned': cards fully mastered (>= 5 reps),
                'new': cards never reviewed
            }
        """

        now = utc_now()
        total = db.query(ReviewCard).filter(ReviewCard.user_id == user_id).count()
        due = db.query(ReviewCard).filter(
            and_(
                ReviewCard.user_id == user_id,
                ReviewCard.next_review <= now,
            )
        ).count()
        learning = db.query(ReviewCard).filter(
            and_(
                ReviewCard.user_id == user_id,
                ReviewCard.repetitions < 5,
                ReviewCard.repetitions > 0,
            )
        ).count()
        learned = db.query(ReviewCard).filter(
            and_(
                ReviewCard.user_id == user_id,
                ReviewCard.repetitions >= 5,
            )
        ).count()
        new = db.query(ReviewCard).filter(
            and_(
                ReviewCard.user_id == user_id,
                ReviewCard.repetitions == 0,
            )
        ).count()

        return {
            "total": total,
            "due": due,
            "learning": learning,
            "learned": learned,
            "new": new,
        }

    @staticmethod
    def get_review_stats(db: Session, user_id: int) -> dict:
        """Get detailed review statistics"""

        cards = db.query(ReviewCard).filter(ReviewCard.user_id == user_id).all()

        if not cards:
            return {
                "cards_reviewed_today": 0,
                "cards_due_today": 0,
                "avg_ease": 2.5,
                "total_reviews": 0,
                "retention_rate": 0.0,
            }

        today_start = utc_now().replace(hour=0, minute=0, second=0, microsecond=0)
        reviewed_today = sum(
            1 for c in cards
            if c.last_reviewed and c.last_reviewed >= today_start
        )
        due_today = sum(
            1 for c in cards
            if c.next_review <= utc_now()
        )
        avg_ease = sum(c.ease_factor for c in cards) / len(cards)
        total_reviews = sum(c.repetitions for c in cards)
        retention = (sum(1 for c in cards if c.repetitions >= 3) / len(cards)) * 100

        return {
            "cards_reviewed_today": reviewed_today,
            "cards_due_today": due_today,
            "avg_ease": round(avg_ease, 2),
            "total_reviews": total_reviews,
            "retention_rate": round(retention, 1),
        }
