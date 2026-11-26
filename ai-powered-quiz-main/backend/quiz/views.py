from django.shortcuts import render
from django.http import JsonResponse


def index(request):
    """Fallback index view for server-rendered checks."""
    return JsonResponse({
        "status": "online",
        "service": "AI-Powered Quiz API Engine",
        "version": "2.0.0"
    })
