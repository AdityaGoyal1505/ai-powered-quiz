import json
from unittest.mock import MagicMock, patch
from datetime import timedelta
from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from .models import Quiz, Question, QuizAttempt, ScheduledTest
from .services.gemini_service import (
    GeminiConfigurationError,
    GeminiGenerationError,
    parse_and_validate_questions,
)


class AuthTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.register_url = reverse('api-auth-register')
        self.login_url = reverse('api-auth-login')
        self.logout_url = reverse('api-auth-logout')
        self.me_url = reverse('api-auth-me')
        self.csrf_url = reverse('api-auth-csrf')

    def test_csrf_endpoint(self):
        response = self.client.get(self.csrf_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('csrfToken', response.data)
        self.assertTrue(len(response.data['csrfToken']) > 10)

    def test_user_registration_success(self):
        payload = {
            'username': 'newlearner',
            'password1': 'SecurePass123!',
            'password2': 'SecurePass123!'
        }
        response = self.client.post(self.register_url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['user']['username'], 'newlearner')
        self.assertTrue(User.objects.filter(username='newlearner').exists())

        # Verify authenticated session
        me_resp = self.client.get(self.me_url)
        self.assertTrue(me_resp.data['authenticated'])
        self.assertEqual(me_resp.data['user']['username'], 'newlearner')

    def test_registration_duplicate_username(self):
        User.objects.create_user(username='existinguser', password='Password123!')
        payload = {
            'username': 'existinguser',
            'password1': 'AnotherPass123!',
            'password2': 'AnotherPass123!'
        }
        response = self.client.post(self.register_url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)

    def test_registration_password_mismatch(self):
        payload = {
            'username': 'user2',
            'password1': 'Password123!',
            'password2': 'PasswordDifferent!'
        }
        response = self.client.post(self.register_url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_registration_short_password(self):
        payload = {
            'username': 'user3',
            'password1': 'short',
            'password2': 'short'
        }
        response = self.client.post(self.register_url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_and_logout(self):
        user = User.objects.create_user(username='testlogin', password='LoginPass123!')
        # Test valid login
        response = self.client.post(self.login_url, {
            'username': 'testlogin',
            'password': 'LoginPass123!'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['user']['username'], 'testlogin')

        # Test authenticated me
        me_resp = self.client.get(self.me_url)
        self.assertTrue(me_resp.data['authenticated'])

        # Test logout
        logout_resp = self.client.post(self.logout_url)
        self.assertEqual(logout_resp.status_code, status.HTTP_200_OK)

        # Test me after logout
        me_after = self.client.get(self.me_url)
        self.assertFalse(me_after.data['authenticated'])
        self.assertIsNone(me_after.data['user'])

    def test_login_invalid_credentials(self):
        User.objects.create_user(username='validuser', password='ValidPass123!')
        response = self.client.post(self.login_url, {
            'username': 'validuser',
            'password': 'WrongPassword!'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)


class QuizGenerationAndParsingTests(TestCase):
    def test_parse_and_validate_questions_clean(self):
        sample_json = json.dumps([
            {
                "question_text": "What is virtual memory?",
                "option_a": "Physical RAM",
                "option_b": "Abstraction of main memory",
                "option_c": "Hard disk only",
                "option_d": "A CPU register",
                "correct_answer": "B",
                "explanation": "Virtual memory provides an abstraction of main memory."
            }
        ] * 5)
        questions = parse_and_validate_questions(sample_json, expected_count=5)
        self.assertEqual(len(questions), 5)
        self.assertEqual(questions[0]['correct_answer'], 'B')
        self.assertEqual(questions[0]['option_a'], 'Physical RAM')

    def test_parse_and_validate_markdown_fence_stripping(self):
        items = [
            {
                "question_text": f"What is concept {i}?",
                "option_a": "Mutual exclusion lock",
                "option_b": "Multi-threaded process",
                "option_c": "Memory multiplexer",
                "option_d": "None of these",
                "correct_answer": "A",
                "explanation": "Explanation for concept.",
            }
            for i in range(1, 6)
        ]
        raw = f"```json\n{json.dumps(items)}\n```"
        questions = parse_and_validate_questions(raw, expected_count=5)
        self.assertEqual(len(questions), 5)
        self.assertEqual(questions[0]['correct_answer'], 'A')

    def test_parse_malformed_json_raises_error(self):
        with self.assertRaises(GeminiGenerationError):
            parse_and_validate_questions("NOT A JSON OBJECT OR ARRAY", expected_count=5)


class QuizLifecycleAndSecurityTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='alice', password='AlicePassword123!')
        self.other_user = User.objects.create_user(username='bob', password='BobPassword123!')
        self.client.force_authenticate(user=self.user)

        self.quiz = Quiz.objects.create(
            user=self.user,
            topic='Computer Networks',
            difficulty='medium',
            total_questions=2,
            time_limit_seconds=120
        )
        self.q1 = Question.objects.create(
            quiz=self.quiz,
            question_text='What layer is TCP?',
            option_a='Application',
            option_b='Transport',
            option_c='Network',
            option_d='Data Link',
            correct_answer='B',
            explanation='TCP operates at the Transport layer.',
            order=1
        )
        self.q2 = Question.objects.create(
            quiz=self.quiz,
            question_text='What layer is IP?',
            option_a='Application',
            option_b='Transport',
            option_c='Network',
            option_d='Physical',
            correct_answer='C',
            explanation='IP operates at the Network layer.',
            order=2
        )

    def test_unauthenticated_access_blocked(self):
        unauth_client = APIClient()
        url = reverse('api-quiz-detail', kwargs={'id': self.quiz.id})
        resp = unauth_client.get(url)
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

    def test_quiz_retrieval_hides_answers_and_explanations(self):
        url = reverse('api-quiz-detail', kwargs={'id': self.quiz.id})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.data

        self.assertEqual(data['id'], self.quiz.id)
        self.assertEqual(data['topic'], 'Computer Networks')
        self.assertEqual(len(data['questions']), 2)

        # CRITICAL SECURITY CHECK:
        for q in data['questions']:
            self.assertNotIn('correct_answer', q)
            self.assertNotIn('explanation', q)
            self.assertIn('options', q)
            self.assertIn('A', q['options'])
            self.assertIn('B', q['options'])
            self.assertIn('C', q['options'])
            self.assertIn('D', q['options'])

    def test_quiz_ownership_isolation(self):
        # Bob should NOT be able to view Alice's quiz
        bob_client = APIClient()
        bob_client.force_authenticate(user=self.other_user)

        url = reverse('api-quiz-detail', kwargs={'id': self.quiz.id})
        response = bob_client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_quiz_submission_and_scoring(self):
        url = reverse('api-quiz-submit', kwargs={'id': self.quiz.id})
        # Q1 correct (B), Q2 incorrect (A)
        payload = {
            'answers': {
                str(self.q1.id): 'B',
                str(self.q2.id): 'A',
            }
        }
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        data = response.data
        self.assertEqual(data['score'], 1)
        self.assertEqual(data['total_questions'], 2)
        self.assertEqual(data['percentage'], 50.0)
        self.assertEqual(len(data['results']), 2)

        # After submission, correct answers and explanations MUST be present
        res1 = next(r for r in data['results'] if r['question_id'] == self.q1.id)
        self.assertTrue(res1['is_correct'])
        self.assertEqual(res1['selected'], 'B')
        self.assertEqual(res1['correct_answer'], 'B')
        self.assertEqual(res1['explanation'], self.q1.explanation)

        res2 = next(r for r in data['results'] if r['question_id'] == self.q2.id)
        self.assertFalse(res2['is_correct'])
        self.assertEqual(res2['selected'], 'A')
        self.assertEqual(res2['correct_answer'], 'C')

        # Verify attempt in database
        self.assertEqual(QuizAttempt.objects.filter(quiz=self.quiz, user=self.user).count(), 1)

    def test_quiz_result_endpoint_retrieval(self):
        # Submit first
        submit_url = reverse('api-quiz-submit', kwargs={'id': self.quiz.id})
        self.client.post(submit_url, {'answers': {str(self.q1.id): 'B'}}, format='json')

        result_url = reverse('api-quiz-result', kwargs={'id': self.quiz.id})
        response = self.client.get(result_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['quiz_id'], self.quiz.id)
        self.assertEqual(response.data['score'], 1)

    @patch('quiz.services.quiz_service.generate_quiz_questions')
    def test_quiz_generation_api(self, mock_gen):
        mock_gen.return_value = [
            {
                'question_text': f'Sample Question {i}',
                'option_a': 'Opt A',
                'option_b': 'Opt B',
                'option_c': 'Opt C',
                'option_d': 'Opt D',
                'correct_answer': 'A',
                'explanation': f'Explanation {i}',
                'order': i,
            }
            for i in range(1, 6)
        ]

        url = reverse('api-quiz-generate')
        payload = {
            'topic': 'Distributed Systems',
            'difficulty': 'hard',
            'count': 5
        }
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('quiz_id', response.data)

        quiz = Quiz.objects.get(id=response.data['quiz_id'])
        self.assertEqual(quiz.topic, 'Distributed Systems')
        self.assertEqual(quiz.difficulty, 'hard')
        self.assertEqual(quiz.total_questions, 5)
        self.assertEqual(quiz.questions.count(), 5)


class DashboardAndHistoryTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='charlie', password='CharliePassword123!')
        self.client.force_authenticate(user=self.user)

        self.quiz = Quiz.objects.create(
            user=self.user,
            topic='Database Internals',
            difficulty='medium',
            total_questions=10,
        )
        self.attempt = QuizAttempt.objects.create(
            user=self.user,
            quiz=self.quiz,
            score=8,
            total_questions=10,
            percentage=80.0,
            answers={},
            breakdown=[],
        )

    def test_dashboard_endpoint(self):
        url = reverse('api-dashboard')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        data = response.data
        self.assertIn('stats', data)
        self.assertEqual(data['stats']['total_quizzes'], 1)
        self.assertEqual(data['stats']['total_attempts'], 1)
        self.assertEqual(data['stats']['avg_accuracy'], 80.0)
        self.assertIn('quizzes', data)
        self.assertIn('recent_attempts', data)

    def test_history_list_and_detail(self):
        list_url = reverse('api-history-list')
        list_resp = self.client.get(list_url)
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_resp.data['attempts']), 1)
        self.assertEqual(list_resp.data['attempts'][0]['topic'], 'Database Internals')

        detail_url = reverse('api-history-detail', kwargs={'attempt_id': self.attempt.id})
        det_resp = self.client.get(detail_url)
        self.assertEqual(det_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(det_resp.data['score'], 8)
        self.assertEqual(det_resp.data['percentage'], 80.0)


class AnalyticsAndScheduledTestTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='diana', password='DianaPassword123!')
        self.client.force_authenticate(user=self.user)

        self.quiz_weak = Quiz.objects.create(
            user=self.user,
            topic='Algorithms',
            difficulty='hard',
            total_questions=10,
        )
        # Attempt with 50% accuracy (< 75%)
        self.attempt_weak = QuizAttempt.objects.create(
            user=self.user,
            quiz=self.quiz_weak,
            score=5,
            total_questions=10,
            percentage=50.0,
            breakdown=[
                {
                    'question_id': 101,
                    'question_text': 'What is the time complexity of Dijkstra with Fibonacci heap?',
                    'selected': 'C',
                    'correct_answer': 'A',
                    'is_correct': False,
                    'explanation': 'It is O(E + V log V).'
                }
            ]
        )

        self.quiz_strong = Quiz.objects.create(
            user=self.user,
            topic='Python Basics',
            difficulty='easy',
            total_questions=10,
        )
        # Attempt with 90% accuracy (>= 75%)
        self.attempt_strong = QuizAttempt.objects.create(
            user=self.user,
            quiz=self.quiz_strong,
            score=9,
            total_questions=10,
            percentage=90.0,
            breakdown=[]
        )

    def test_weakness_analysis_categorization(self):
        url = reverse('api-analytics-weaknesses')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        data = response.data
        self.assertEqual(data['total_topics_analyzed'], 2)

        # Weakness check (Algorithms at 50%)
        weak_topics = [w['topic'] for w in data['weaknesses']]
        self.assertIn('Algorithms', weak_topics)
        weak_algo = next(w for w in data['weaknesses'] if w['topic'] == 'Algorithms')
        self.assertEqual(weak_algo['accuracy'], 50.0)
        self.assertTrue(len(weak_algo['weak_sub_concepts']) > 0)
        self.assertTrue(len(weak_algo['learning_path']) > 0)

        # Proficient check (Python Basics at 90%)
        prof_topics = [p['topic'] for p in data['proficient_topics']]
        self.assertIn('Python Basics', prof_topics)

    def test_schedule_cancel_and_complete_test(self):
        # 1. Schedule a test
        sched_url = reverse('api-analytics-schedule-test')
        payload = {
            'topic': 'Algorithms',
            'difficulty': 'medium',
            'count': 10,
            'days': 2,
            'reason': '2-Day Spaced Repetition test for Algorithms'
        }
        res = self.client.post(sched_url, payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        test_id = res.data['test_id']

        test_obj = ScheduledTest.objects.get(id=test_id)
        self.assertEqual(test_obj.status, 'pending')
        self.assertEqual(test_obj.topic, 'Algorithms')

        # 2. List scheduled tests
        list_url = reverse('api-analytics-scheduled-tests')
        list_res = self.client.get(list_url)
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertTrue(any(t['id'] == test_id for t in list_res.data))

        # 3. Complete scheduled test
        comp_url = reverse('api-analytics-complete-scheduled-test', kwargs={'id': test_id})
        comp_res = self.client.post(comp_url)
        self.assertEqual(comp_res.status_code, status.HTTP_200_OK)

        test_obj.refresh_from_db()
        self.assertEqual(test_obj.status, 'completed')
        self.assertIsNotNone(test_obj.completed_at)

        # 4. Schedule another and cancel
        res2 = self.client.post(sched_url, payload, format='json')
        test_id2 = res2.data['test_id']
        cancel_url = reverse('api-analytics-cancel-scheduled-test', kwargs={'id': test_id2})
        cancel_res = self.client.post(cancel_url)
        self.assertEqual(cancel_res.status_code, status.HTTP_200_OK)

        test_obj2 = ScheduledTest.objects.get(id=test_id2)
        self.assertEqual(test_obj2.status, 'cancelled')

    def test_overall_summary_and_leaderboard(self):
        # Create second user with higher total score (e.g. 25 points vs Diana's 14)
        user2 = User.objects.create_user(username='topscorer', password='TopPassword123!')
        quiz2 = Quiz.objects.create(user=user2, topic='Algorithms', total_questions=25)
        QuizAttempt.objects.create(user=user2, quiz=quiz2, score=25, total_questions=25, percentage=100.0)

        url = reverse('api-analytics-summary')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        data = response.data
        self.assertIn('lifetime_stats', data)
        self.assertIn('leaderboard', data)
        self.assertIn('topic_breakdown', data)

        leaderboard = data['leaderboard']
        self.assertTrue(len(leaderboard) >= 2)
        # Verify rank 1 is topscorer
        self.assertEqual(leaderboard[0]['username'], 'topscorer')
        self.assertEqual(leaderboard[0]['rank'], 1)
