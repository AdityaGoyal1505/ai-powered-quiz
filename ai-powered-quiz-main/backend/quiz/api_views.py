from datetime import timedelta
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.db.models import Avg
from django.middleware.csrf import get_token
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Quiz, QuizAttempt, ScheduledTest
from .serializers import (
    LoginSerializer,
    QuizAttemptListSerializer,
    QuizDetailSerializer,
    QuizListSerializer,
    RegisterSerializer,
    ScheduledTestSerializer,
    UserSerializer,
)
from .services.analytics_service import (
    get_overall_summary_data,
    get_weakness_analysis_data,
)
from .services.gemini_service import (
    GeminiConfigurationError,
    GeminiGenerationError,
)
from .services.quiz_service import (
    create_quiz_from_ai,
    evaluate_submission,
    format_attempt_result,
)
from .utils import sanitize_topic


# ==============================================================================
# Authentication Endpoints
# ==============================================================================

@api_view(['GET'])
@permission_classes([AllowAny])
def csrf_token_view(request):
    """
    Returns a valid CSRF token and sets the csrftoken cookie.
    Frontend calls this on boot or before authenticated mutation requests.
    """
    token = get_token(request)
    return Response({'csrfToken': token})


@api_view(['GET'])
@permission_classes([AllowAny])
def me_view(request):
    """
    Returns current authentication session status and user data.
    """
    if request.user.is_authenticated:
        return Response({
            'authenticated': True,
            'user': UserSerializer(request.user).data,
        })
    return Response({
        'authenticated': False,
        'user': None,
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    """
    Registers a new user account with session login.
    """
    serializer = RegisterSerializer(data=request.data)
    if not serializer.is_valid():
        first_error = "Validation error"
        for field, errs in serializer.errors.items():
            if isinstance(errs, list) and errs:
                first_error = str(errs[0])
                break
        return Response(
            {'error': first_error, 'detail': serializer.errors},
            status=status.HTTP_400_BAD_REQUEST
        )

    validated = serializer.validated_data
    username = validated['username']
    password = validated['password1']

    user = User.objects.create_user(username=username, password=password)
    login(request, user)

    return Response({
        'message': 'Registration successful',
        'user': UserSerializer(user).data,
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """
    Authenticates user credentials and establishes HTTP-only session.
    """
    serializer = LoginSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(
            {'error': 'Username and password are required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    username = serializer.validated_data['username']
    password = serializer.validated_data['password']

    user = authenticate(request, username=username, password=password)
    if user is None:
        return Response(
            {'error': 'Invalid username or password.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    login(request, user)
    return Response({
        'message': 'Login successful',
        'user': UserSerializer(user).data,
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def logout_view(request):
    """
    Terminates current session.
    """
    logout(request)
    return Response({'message': 'Logout successful'})


# ==============================================================================
# Dashboard Endpoints
# ==============================================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_view(request):
    """
    Returns user dashboard metrics, recent quizzes, and recent attempt records.
    """
    user = request.user
    user_quizzes = Quiz.objects.filter(user=user).order_by('-created_at')
    user_attempts = QuizAttempt.objects.filter(user=user).select_related('quiz').order_by('-completed_at')

    total_quizzes = user_quizzes.count()
    total_attempts = user_attempts.count()

    avg_accuracy_val = user_attempts.aggregate(avg=Avg('percentage'))['avg']
    avg_accuracy = round(float(avg_accuracy_val), 1) if avg_accuracy_val is not None else 0.0

    recent_quizzes = user_quizzes[:12]
    recent_attempts = user_attempts[:6]

    return Response({
        'stats': {
            'total_quizzes': total_quizzes,
            'total_attempts': total_attempts,
            'avg_accuracy': avg_accuracy,
        },
        'quizzes': QuizListSerializer(recent_quizzes, many=True).data,
        'recent_attempts': QuizAttemptListSerializer(recent_attempts, many=True).data,
    })


# ==============================================================================
# Quiz Lifecycle Endpoints
# ==============================================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_quiz_view(request):
    """
    Generates a new calibrated quiz dynamically using Google Gemini AI.
    """
    topic = str(request.data.get('topic', '')).strip()
    difficulty = str(request.data.get('difficulty', 'medium')).strip().lower()
    raw_count = request.data.get('count', 10)

    if not topic:
        return Response(
            {'error': 'Topic is required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(topic) > 200:
        return Response(
            {'error': 'Topic must be at most 200 characters.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        count = int(raw_count)
        if count < 5 or count > 25:
            return Response(
                {'error': 'Question count must be between 5 and 25.'},
                status=status.HTTP_400_BAD_REQUEST
            )
    except (ValueError, TypeError):
        return Response(
            {'error': 'Invalid question count.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if difficulty not in ('easy', 'medium', 'hard'):
        difficulty = 'medium'

    try:
        quiz = create_quiz_from_ai(
            user=request.user,
            topic=topic,
            difficulty=difficulty,
            count=count
        )
        return Response({
            'message': 'Quiz generated successfully!',
            'quiz_id': quiz.id,
        }, status=status.HTTP_201_CREATED)

    except GeminiConfigurationError as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    except GeminiGenerationError as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_502_BAD_GATEWAY
        )
    except Exception as e:
        return Response(
            {'error': f'An unexpected error occurred during quiz synthesis: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def quiz_detail_view(request, id):
    """
    Fetches quiz questions for an active test session.
    NEVER exposes correct answers or explanations.
    """
    try:
        quiz = Quiz.objects.get(id=id, user=request.user)
    except Quiz.DoesNotExist:
        return Response(
            {'error': 'Quiz not found or you do not have permission to access it.'},
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = QuizDetailSerializer(quiz)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_quiz_view(request, id):
    """
    Evaluates submitted answers, records a QuizAttempt,
    and returns full results with answers and explanations.
    """
    try:
        quiz = Quiz.objects.get(id=id, user=request.user)
    except Quiz.DoesNotExist:
        return Response(
            {'error': 'Quiz not found or you do not have permission to access it.'},
            status=status.HTTP_404_NOT_FOUND
        )

    answers = request.data.get('answers')
    if answers is None or not isinstance(answers, dict):
        answers = {}

    result_data = evaluate_submission(quiz, request.user, answers)
    return Response(result_data, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def quiz_result_view(request, id):
    """
    Retrieves full evaluated attempt result for a quiz.
    Supports optional ?attempt_id= query param.
    """
    try:
        quiz = Quiz.objects.get(id=id, user=request.user)
    except Quiz.DoesNotExist:
        return Response(
            {'error': 'Quiz not found or you do not have permission to access it.'},
            status=status.HTTP_404_NOT_FOUND
        )

    attempt_id = request.query_params.get('attempt_id')
    if attempt_id:
        try:
            attempt = QuizAttempt.objects.get(id=attempt_id, quiz=quiz, user=request.user)
        except QuizAttempt.DoesNotExist:
            return Response(
                {'error': 'Quiz attempt not found.'},
                status=status.HTTP_404_NOT_FOUND
            )
    else:
        attempt = QuizAttempt.objects.filter(quiz=quiz, user=request.user).order_by('-completed_at').first()
        if not attempt:
            return Response(
                {'error': 'No completed attempt found for this quiz.'},
                status=status.HTTP_404_NOT_FOUND
            )

    return Response(format_attempt_result(attempt))


# ==============================================================================
# Quiz History Endpoints
# ==============================================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def history_list_view(request):
    """
    Returns all historical quiz attempts completed by the authenticated user.
    """
    attempts = QuizAttempt.objects.filter(user=request.user).select_related('quiz').order_by('-completed_at')
    serializer = QuizAttemptListSerializer(attempts, many=True)
    return Response({'attempts': serializer.data})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def history_detail_view(request, attempt_id):
    """
    Returns full question breakdown and explanation for a historical attempt.
    """
    try:
        attempt = QuizAttempt.objects.select_related('quiz').get(id=attempt_id, user=request.user)
    except QuizAttempt.DoesNotExist:
        return Response(
            {'error': 'Attempt record not found or access denied.'},
            status=status.HTTP_404_NOT_FOUND
        )

    return Response(format_attempt_result(attempt))


# ==============================================================================
# Analytics, Weakness & Spaced Repetition Endpoints
# ==============================================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def weakness_analysis_view(request):
    """
    Returns AI-assisted weakness analysis, diagnosed concepts, and pending tests.
    """
    data = get_weakness_analysis_data(request.user)
    return Response(data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def schedule_test_view(request):
    """
    Schedules an automated spaced repetition revision test.
    """
    topic = str(request.data.get('topic', '')).strip()
    difficulty = str(request.data.get('difficulty', 'medium')).strip().lower()
    raw_count = request.data.get('count', 10)
    raw_days = request.data.get('days', 2)
    reason = str(request.data.get('reason', '')).strip()

    clean_topic = sanitize_topic(topic)
    if not clean_topic:
        return Response(
            {'error': 'Topic is required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        count = max(5, min(int(raw_count), 25))
    except (ValueError, TypeError):
        count = 10

    try:
        days = max(1, min(int(raw_days), 90))
    except (ValueError, TypeError):
        days = 2

    scheduled_date = timezone.now() + timedelta(days=days)

    test = ScheduledTest.objects.create(
        user=request.user,
        topic=clean_topic,
        difficulty=difficulty if difficulty in ('easy', 'medium', 'hard') else 'medium',
        question_count=count,
        scheduled_date=scheduled_date,
        reason=reason or f"{days}-Day Spaced Repetition revision test",
        status='pending'
    )

    return Response({
        'message': f"Test for '{clean_topic}' scheduled for {days} days from now!",
        'test_id': test.id,
    }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def scheduled_tests_list_view(request):
    """
    Returns list of pending / active scheduled revision tests.
    """
    tests = ScheduledTest.objects.filter(user=request.user, status='pending').order_by('scheduled_date')
    serializer = ScheduledTestSerializer(tests, many=True)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cancel_scheduled_test_view(request, id):
    """
    Cancels a scheduled revision test.
    """
    try:
        test = ScheduledTest.objects.get(id=id, user=request.user)
    except ScheduledTest.DoesNotExist:
        return Response(
            {'error': 'Scheduled test not found or access denied.'},
            status=status.HTTP_404_NOT_FOUND
        )

    test.status = 'cancelled'
    test.save(update_fields=['status'])
    return Response({'message': f"Scheduled test for '{test.topic}' cancelled."})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def complete_scheduled_test_view(request, id):
    """
    Marks a scheduled test as completed.
    """
    try:
        test = ScheduledTest.objects.get(id=id, user=request.user)
    except ScheduledTest.DoesNotExist:
        return Response(
            {'error': 'Scheduled test not found or access denied.'},
            status=status.HTTP_404_NOT_FOUND
        )

    test.status = 'completed'
    test.completed_at = timezone.now()
    test.save(update_fields=['status', 'completed_at'])
    return Response({'message': f"Scheduled test for '{test.topic}' marked as completed."})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def overall_summary_view(request):
    """
    Returns lifetime cross-topic statistics and global scholar leaderboard.
    """
    data = get_overall_summary_data(request.user)
    return Response(data)
