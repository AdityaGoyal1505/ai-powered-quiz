from django.contrib import admin
from .models import Quiz, Question, QuizAttempt, ScheduledTest


class QuestionInline(admin.TabularInline):
    model = Question
    extra = 0
    fields = ('order', 'question_text', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_answer')


@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = ('id', 'topic', 'difficulty', 'user', 'total_questions', 'created_at')
    list_filter = ('difficulty', 'created_at')
    search_fields = ('topic', 'user__username')
    inlines = [QuestionInline]


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ('id', 'quiz', 'order', 'question_text', 'correct_answer')
    list_filter = ('correct_answer',)
    search_fields = ('question_text', 'quiz__topic')


@admin.register(QuizAttempt)
class QuizAttemptAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'quiz', 'score', 'total_questions', 'percentage', 'completed_at')
    list_filter = ('completed_at',)
    search_fields = ('user__username', 'quiz__topic')


@admin.register(ScheduledTest)
class ScheduledTestAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'topic', 'difficulty', 'scheduled_date', 'status', 'created_at')
    list_filter = ('status', 'difficulty', 'scheduled_date')
    search_fields = ('topic', 'user__username')
