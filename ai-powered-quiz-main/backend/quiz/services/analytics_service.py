from collections import defaultdict
from django.utils import timezone
from django.contrib.auth.models import User
from ..models import QuizAttempt, ScheduledTest
from ..utils import calculate_streak
from .gemini_service import generate_weakness_insights


def get_weakness_analysis_data(user) -> dict:
    """
    Analyzes historical quiz attempts to categorize weak vs proficient topics,
    generates AI insights for weak sub-concepts, and attaches scheduled tests.
    """
    attempts = QuizAttempt.objects.filter(user=user).select_related('quiz').order_by('completed_at')

    topic_stats = defaultdict(lambda: {
        'total_correct': 0,
        'total_attempted': 0,
        'missed_items': [],
    })

    for att in attempts:
        topic = att.quiz.topic
        topic_stats[topic]['total_correct'] += att.score
        topic_stats[topic]['total_attempted'] += att.total_questions
        for item in att.breakdown:
            if not item.get('is_correct'):
                topic_stats[topic]['missed_items'].append(item)

    # Active scheduled tests indexed by topic (lowercase for robust match)
    active_scheduled = ScheduledTest.objects.filter(
        user=user,
        status='pending'
    ).order_by('scheduled_date')

    scheduled_map = {}
    for st in active_scheduled:
        key = st.topic.strip().lower()
        if key not in scheduled_map:
            scheduled_map[key] = {
                'id': st.id,
                'days_remaining': st.days_remaining
            }

    weaknesses = []
    proficient_topics = []

    for topic, stats in topic_stats.items():
        total_att = stats['total_attempted']
        total_cor = stats['total_correct']
        accuracy = round((total_cor / total_att) * 100.0, 1) if total_att > 0 else 0.0
        missed_count = total_att - total_cor

        if accuracy < 75.0:
            insights = generate_weakness_insights(topic, stats['missed_items'])
            scheduled_info = scheduled_map.get(topic.strip().lower())

            weaknesses.append({
                'topic': topic,
                'accuracy': accuracy,
                'total_correct': total_cor,
                'total_attempted': total_att,
                'missed_count': missed_count,
                'weak_sub_concepts': insights.get('weak_sub_concepts', []),
                'learning_path': insights.get('learning_path', ''),
                'scheduled_test': scheduled_info,
            })
        else:
            proficient_topics.append({
                'topic': topic,
                'accuracy': accuracy,
                'total_correct': total_cor,
                'total_attempted': total_att,
            })

    # Sort weaknesses by lowest accuracy first
    weaknesses.sort(key=lambda w: w['accuracy'])
    # Sort proficient by highest accuracy first
    proficient_topics.sort(key=lambda p: -p['accuracy'])

    pending_tasks = [
        {
            'id': st.id,
            'topic': st.topic,
            'difficulty': st.difficulty,
            'question_count': st.question_count,
            'reason': st.reason,
            'days_remaining': st.days_remaining,
            'is_due': st.is_due,
            'scheduled_date': st.scheduled_date.isoformat(),
        }
        for st in active_scheduled
    ]

    return {
        'total_topics_analyzed': len(topic_stats),
        'weaknesses': weaknesses,
        'proficient_topics': proficient_topics,
        'pending_tasks': pending_tasks,
    }


def get_overall_summary_data(user) -> dict:
    """
    Computes lifetime platform statistics, global scholar leaderboard,
    and individual topic performance matrix.
    """
    user_attempts = QuizAttempt.objects.filter(user=user).select_related('quiz')

    total_quizzes = user_attempts.count()
    total_questions = sum(a.total_questions for a in user_attempts)
    total_score = sum(a.score for a in user_attempts)
    overall_accuracy = round((total_score / total_questions) * 100.0, 1) if total_questions > 0 else 0.0
    streak_days = calculate_streak(user)

    # Topic-wise performance breakdown for current user
    topic_map = defaultdict(lambda: {
        'attempts': 0,
        'total_questions': 0,
        'score': 0,
    })

    for att in user_attempts:
        t = att.quiz.topic
        topic_map[t]['attempts'] += 1
        topic_map[t]['total_questions'] += att.total_questions
        topic_map[t]['score'] += att.score

    topic_breakdown = []
    best_topic = None
    weakest_topic = None
    best_acc = -1.0
    lowest_acc = 101.0

    for topic_name, data in topic_map.items():
        q_count = data['total_questions']
        s_count = data['score']
        acc = round((s_count / q_count) * 100.0, 1) if q_count > 0 else 0.0

        if acc > best_acc:
            best_acc = acc
            best_topic = topic_name
        if acc < lowest_acc:
            lowest_acc = acc
            weakest_topic = topic_name

        topic_breakdown.append({
            'topic': topic_name,
            'attempts': data['attempts'],
            'total_questions': q_count,
            'score': s_count,
            'accuracy': acc,
        })

    topic_breakdown.sort(key=lambda t: -t['accuracy'])

    # Global Leaderboard calculation across all users with attempts
    all_users = User.objects.all()
    user_stats_list = []

    for u in all_users:
        u_attempts = QuizAttempt.objects.filter(user=u)
        u_quiz_count = u_attempts.count()
        if u_quiz_count == 0 and u != user:
            continue
        u_score = sum(a.score for a in u_attempts)
        u_total_q = sum(a.total_questions for a in u_attempts)
        u_acc = round((u_score / u_total_q) * 100.0, 1) if u_total_q > 0 else 0.0

        user_stats_list.append({
            'user_id': u.id,
            'username': u.username,
            'total_score': u_score,
            'total_quizzes': u_quiz_count,
            'accuracy': u_acc,
            'is_current_user': (u.id == user.id),
        })

    # Sort leaderboard by total_score desc, accuracy desc, total_quizzes desc
    user_stats_list.sort(key=lambda x: (-x['total_score'], -x['accuracy'], -x['total_quizzes']))

    # Assign ranks
    user_rank = 1
    total_players = max(1, len(user_stats_list))
    currentUserEntry = None

    for idx, player in enumerate(user_stats_list):
        player['rank'] = idx + 1
        if player['is_current_user']:
            user_rank = player['rank']
            currentUserEntry = player

    # Percentile: top rank = 100%
    if total_quizzes == 0:
        percentile = 0.0
    elif total_players <= 1:
        percentile = 100.0
    else:
        percentile = round(((total_players - user_rank) / (total_players - 1)) * 100.0, 1)
        percentile = max(1.0, min(100.0, percentile))

    # Top 15 on leaderboard
    top_leaderboard = user_stats_list[:15]

    # Show pinned currentUserEntry only if user is ranked outside top 15
    pinned_user_entry = currentUserEntry if user_rank > 15 else None

    return {
        'lifetime_stats': {
            'total_quizzes': total_quizzes,
            'total_questions': total_questions,
            'total_score': total_score,
            'overall_accuracy': overall_accuracy,
            'streak_days': streak_days,
            'best_topic': best_topic,
            'weakest_topic': weakest_topic,
            'user_rank': user_rank,
            'total_players': total_players,
            'percentile': percentile,
        },
        'leaderboard': top_leaderboard,
        'current_user_entry': pinned_user_entry,
        'topic_breakdown': topic_breakdown,
    }
