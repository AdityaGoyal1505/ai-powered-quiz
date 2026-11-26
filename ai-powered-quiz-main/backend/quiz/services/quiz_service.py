from django.db import transaction
from django.utils import timezone
from ..models import Quiz, Question, QuizAttempt
from ..utils import sanitize_topic
from .gemini_service import generate_quiz_questions


def create_quiz_from_ai(user, topic: str, difficulty: str, count: int) -> Quiz:
    """
    Coordinates AI question generation and database persistence within a transaction.
    """
    clean_topic = sanitize_topic(topic)
    clean_diff = difficulty.lower() if difficulty in ('easy', 'medium', 'hard') else 'medium'
    num_count = max(5, min(int(count), 25))

    raw_questions = generate_quiz_questions(
        topic=clean_topic,
        difficulty=clean_diff,
        count=num_count
    )

    with transaction.atomic():
        quiz = Quiz.objects.create(
            user=user,
            topic=clean_topic,
            difficulty=clean_diff,
            total_questions=len(raw_questions),
            time_limit_seconds=len(raw_questions) * 60,
            status='active'
        )

        question_objs = [
            Question(
                quiz=quiz,
                question_text=q['question_text'],
                option_a=q['option_a'],
                option_b=q['option_b'],
                option_c=q['option_c'],
                option_d=q['option_d'],
                correct_answer=q['correct_answer'],
                explanation=q['explanation'],
                order=idx + 1
            )
            for idx, q in enumerate(raw_questions)
        ]
        Question.objects.bulk_create(question_objs)

    return quiz


def evaluate_submission(quiz: Quiz, user, answers: dict) -> dict:
    """
    Evaluates submitted user answers, computes score & accuracy, stores attempt,
    and returns full result breakdown with explanations.
    """
    questions = quiz.questions.all().order_by('order', 'id')
    score = 0
    total = len(questions)
    results = []

    # answers dict can have string keys representing question IDs
    normalized_answers = {str(k): str(v).strip().upper() for k, v in (answers or {}).items()}

    for q in questions:
        q_id_str = str(q.id)
        selected = normalized_answers.get(q_id_str)
        if selected not in ('A', 'B', 'C', 'D'):
            selected = None

        is_correct = (selected == q.correct_answer)
        if is_correct:
            score += 1

        results.append({
            'question_id': q.id,
            'question_text': q.question_text,
            'options': q.options,
            'selected': selected,
            'correct_answer': q.correct_answer,
            'is_correct': is_correct,
            'explanation': q.explanation,
        })

    percentage = round((score / total) * 100.0, 1) if total > 0 else 0.0

    attempt = QuizAttempt.objects.create(
        user=user,
        quiz=quiz,
        score=score,
        total_questions=total,
        percentage=percentage,
        answers=normalized_answers,
        breakdown=results,
        completed_at=timezone.now()
    )

    return format_attempt_result(attempt, results)


def format_attempt_result(attempt: QuizAttempt, results_breakdown: list = None) -> dict:
    """
    Formats a QuizAttempt instance into the exact response format expected by ResultsPage.
    """
    quiz = attempt.quiz
    results = results_breakdown if results_breakdown is not None else attempt.breakdown

    return {
        'attempt_id': attempt.id,
        'quiz_id': quiz.id,
        'topic': quiz.topic,
        'difficulty': quiz.difficulty,
        'score': attempt.score,
        'total_questions': attempt.total_questions,
        'percentage': attempt.percentage,
        'completed_at': attempt.completed_at.isoformat(),
        'results': results,
    }
