from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Quiz, Question, QuizAttempt, ScheduledTest


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email')


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150, min_length=3)
    password1 = serializers.CharField(write_only=True, min_length=8)
    password2 = serializers.CharField(write_only=True, min_length=8)

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("A user with that username already exists.")
        return value

    def validate(self, data):
        if data['password1'] != data['password2']:
            raise serializers.ValidationError({"password2": "Passwords do not match."})
        return data


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)


class QuestionDetailSerializer(serializers.ModelSerializer):
    """Safe question serializer that NEVER leaks correct answer or explanation."""
    options = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = ('id', 'question_text', 'options')

    def get_options(self, obj):
        return obj.options


class QuizDetailSerializer(serializers.ModelSerializer):
    """Quiz serializer for test takers - hides answers/explanations."""
    questions = QuestionDetailSerializer(many=True, read_only=True)

    class Meta:
        model = Quiz
        fields = (
            'id',
            'topic',
            'difficulty',
            'time_limit_seconds',
            'total_questions',
            'questions',
        )


class QuizListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Quiz
        fields = (
            'id',
            'topic',
            'difficulty',
            'total_questions',
            'created_at',
        )


class QuizAttemptListSerializer(serializers.ModelSerializer):
    topic = serializers.CharField(source='quiz.topic', read_only=True)
    difficulty = serializers.CharField(source='quiz.difficulty', read_only=True)
    quiz_id = serializers.IntegerField(source='quiz.id', read_only=True)

    class Meta:
        model = QuizAttempt
        fields = (
            'id',
            'quiz_id',
            'topic',
            'difficulty',
            'score',
            'total_questions',
            'percentage',
            'completed_at',
        )


class ScheduledTestSerializer(serializers.ModelSerializer):
    days_remaining = serializers.IntegerField(read_only=True)
    is_due = serializers.BooleanField(read_only=True)

    class Meta:
        model = ScheduledTest
        fields = (
            'id',
            'topic',
            'difficulty',
            'question_count',
            'scheduled_date',
            'status',
            'reason',
            'days_remaining',
            'is_due',
            'created_at',
            'completed_at',
        )
