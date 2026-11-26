from django.urls import path
from . import api_views

urlpatterns = [
    # Authentication routes
    path('auth/csrf/', api_views.csrf_token_view, name='api-auth-csrf'),
    path('auth/me/', api_views.me_view, name='api-auth-me'),
    path('auth/register/', api_views.register_view, name='api-auth-register'),
    path('auth/login/', api_views.login_view, name='api-auth-login'),
    path('auth/logout/', api_views.logout_view, name='api-auth-logout'),

    # Dashboard route
    path('dashboard/', api_views.dashboard_view, name='api-dashboard'),

    # Quiz lifecycle routes
    path('quizzes/generate/', api_views.generate_quiz_view, name='api-quiz-generate'),
    path('quizzes/<int:id>/', api_views.quiz_detail_view, name='api-quiz-detail'),
    path('quizzes/<int:id>/submit/', api_views.submit_quiz_view, name='api-quiz-submit'),
    path('quizzes/<int:id>/result/', api_views.quiz_result_view, name='api-quiz-result'),

    # History routes
    path('history/', api_views.history_list_view, name='api-history-list'),
    path('history/<int:attempt_id>/', api_views.history_detail_view, name='api-history-detail'),

    # Analytics, Weakness & Spaced Repetition routes
    path('analytics/weaknesses/', api_views.weakness_analysis_view, name='api-analytics-weaknesses'),
    path('analytics/schedule-test/', api_views.schedule_test_view, name='api-analytics-schedule-test'),
    path('analytics/scheduled-tests/', api_views.scheduled_tests_list_view, name='api-analytics-scheduled-tests'),
    path('analytics/scheduled-tests/<int:id>/cancel/', api_views.cancel_scheduled_test_view, name='api-analytics-cancel-scheduled-test'),
    path('analytics/scheduled-tests/<int:id>/complete/', api_views.complete_scheduled_test_view, name='api-analytics-complete-scheduled-test'),
    path('analytics/summary/', api_views.overall_summary_view, name='api-analytics-summary'),
]
