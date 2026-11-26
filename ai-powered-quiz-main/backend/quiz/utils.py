import re

def sanitize_topic(topic: str) -> str:
    """Sanitize and clean up user-supplied quiz topic."""
    if not topic:
        return ""
    # Strip whitespace, collapse repeated spaces
    cleaned = re.sub(r'\s+', ' ', topic.strip())
    return cleaned[:200]


def calculate_streak(user) -> int:
    """
    Calculate consecutive active days for the user based on QuizAttempt dates.
    """
    from django.utils import timezone
    from datetime import timedelta
    from .models import QuizAttempt

    attempts = QuizAttempt.objects.filter(user=user).order_by('-completed_at')
    if not attempts.exists():
        return 0

    distinct_dates = set()
    for att in attempts:
        distinct_dates.add(att.completed_at.date())

    today = timezone.now().date()
    yesterday = today - timedelta(days=1)

    # Streak is active if user completed a quiz today or yesterday
    if today not in distinct_dates and yesterday not in distinct_dates:
        return 0

    streak = 0
    current_check = today if today in distinct_dates else yesterday

    while current_check in distinct_dates:
        streak += 1
        current_check -= timedelta(days=1)

    return streak
