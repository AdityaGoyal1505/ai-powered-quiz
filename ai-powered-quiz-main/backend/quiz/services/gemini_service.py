import json
import logging
import re
from django.conf import settings

logger = logging.getLogger(__name__)


class GeminiConfigurationError(Exception):
    """Raised when Gemini API key is missing or invalid."""
    pass


class GeminiGenerationError(Exception):
    """Raised when question generation or validation fails."""
    pass


def get_gemini_client():
    """Initializes and returns the Google GenAI client."""
    api_key = getattr(settings, 'GEMINI_API_KEY', '') or ''
    if not api_key:
        raise GeminiConfigurationError(
            "Gemini API key is not configured. Please set GEMINI_API_KEY in backend/.env"
        )
    try:
        from google import genai
        return genai.Client(api_key=api_key)
    except ImportError as e:
        raise GeminiConfigurationError(
            f"google-genai package is not installed: {str(e)}"
        )


def generate_quiz_questions(topic: str, difficulty: str, count: int) -> list:
    """
    Generates calibrated multiple-choice questions using Google Gemini AI.
    Returns a list of validated question dictionaries.
    """
    client = get_gemini_client()

    prompt = f"""
You are an expert examiner and pedagogy specialist.
Create a multiple choice quiz on the topic: "{topic}".
Difficulty level: {difficulty}
Exact number of questions required: {count}

For each question:
1. Provide a clear, precise, and academically sound question text.
2. Provide exactly four distinct options labelled A, B, C, and D.
3. Mark exactly one option as the correct answer ("A", "B", "C", or "D").
4. Provide a thorough pedagogical explanation explaining why the correct answer is right and why the other options are distractors.

You MUST respond strictly with a valid JSON array of objects, with NO Markdown formatting, NO ```json backticks, and NO extraneous text.
Schema for each element:
{{
  "question_text": "string",
  "option_a": "string",
  "option_b": "string",
  "option_c": "string",
  "option_d": "string",
  "correct_answer": "A" | "B" | "C" | "D",
  "explanation": "string"
}}
"""

    model_name = getattr(settings, 'GEMINI_MODEL', 'gemini-2.5-flash')

    try:
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
        )
        raw_text = response.text or ""
    except Exception as e:
        logger.error(f"Gemini API call failed: {str(e)}")
        raise GeminiGenerationError(f"Gemini AI service error: {str(e)}")

    return parse_and_validate_questions(raw_text, expected_count=count)


def parse_and_validate_questions(raw_text: str, expected_count: int = 10) -> list:
    """
    Parses and thoroughly validates raw AI JSON output.
    """
    cleaned = raw_text.strip()
    # Strip markdown code fencing if present
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    cleaned = cleaned.strip()

    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        # Try finding json array within text
        match = re.search(r'\[\s*\{.*\}\s*\]', cleaned, re.DOTALL)
        if match:
            try:
                data = json.loads(match.group(0))
            except Exception:
                raise GeminiGenerationError("AI returned malformed JSON output.")
        else:
            raise GeminiGenerationError(f"Failed to parse JSON response: {str(exc)}")

    if not isinstance(data, list):
        raise GeminiGenerationError("AI output must be a JSON array of questions.")

    validated = []
    for idx, item in enumerate(data):
        if not isinstance(item, dict):
            continue

        q_text = str(item.get("question_text", "")).strip()
        opt_a = str(item.get("option_a", "")).strip()
        opt_b = str(item.get("option_b", "")).strip()
        opt_c = str(item.get("option_c", "")).strip()
        opt_d = str(item.get("option_d", "")).strip()
        correct = str(item.get("correct_answer", "")).strip().upper()
        explanation = str(item.get("explanation", "")).strip()

        # Handle variations where options were keyed as options: {A, B, C, D}
        if not (opt_a and opt_b and opt_c and opt_d) and "options" in item and isinstance(item["options"], dict):
            opts = item["options"]
            opt_a = opt_a or str(opts.get("A", "")).strip()
            opt_b = opt_b or str(opts.get("B", "")).strip()
            opt_c = opt_c or str(opts.get("C", "")).strip()
            opt_d = opt_d or str(opts.get("D", "")).strip()

        if not q_text:
            continue
        if not (opt_a and opt_b and opt_c and opt_d):
            continue
        if correct not in ("A", "B", "C", "D"):
            # Attempt to normalize e.g. "Option A" or "a"
            match = re.search(r'[A-D]', correct)
            if match:
                correct = match.group(0)
            else:
                continue

        if not explanation:
            explanation = f"Option {correct} is the correct solution for this question."

        validated.append({
            "question_text": q_text,
            "option_a": opt_a,
            "option_b": opt_b,
            "option_c": opt_c,
            "option_d": opt_d,
            "correct_answer": correct,
            "explanation": explanation,
            "order": idx + 1,
        })

    if len(validated) < min(expected_count, 5):
        raise GeminiGenerationError(
            f"Generated {len(validated)} valid questions, but at least {min(expected_count, 5)} are required."
        )

    # Return up to expected count
    return validated[:expected_count]


def generate_weakness_insights(topic: str, missed_items: list) -> dict:
    """
    Analyzes missed questions and generates conceptual diagnosis & learning path.
    Falls back gracefully to data-driven heuristics if AI is unavailable.
    """
    if not missed_items:
        return {
            "weak_sub_concepts": [],
            "learning_path": f"Continue standard practice to maintain mastery in {topic}."
        }

    # Attempt AI analysis if Gemini is configured
    try:
        client = get_gemini_client()
        missed_summary = "\n".join([
            f"- Question: {item.get('question_text', '')}\n  User selected: {item.get('selected')}, Correct: {item.get('correct_answer')}\n  Explanation: {item.get('explanation', '')}"
            for item in missed_items[:8]
        ])

        prompt = f"""
You are an adaptive learning analytics engine.
Analyze these incorrectly answered questions for the topic "{topic}":
{missed_summary}

Tasks:
1. Identify 2 to 4 specific weak sub-concepts or misconceptions evident from the mistakes.
2. Provide a 1-to-2 sentence personalized learning path recommending what to study and how to correct the misconception.

Respond strictly in valid JSON format:
{{
  "weak_sub_concepts": ["subconcept 1", "subconcept 2"],
  "learning_path": "string"
}}
"""
        model_name = getattr(settings, 'GEMINI_MODEL', 'gemini-2.5-flash')
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
        )
        cleaned = response.text.strip()
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict) and "weak_sub_concepts" in parsed:
            return {
                "weak_sub_concepts": [str(c) for c in parsed.get("weak_sub_concepts", []) if c],
                "learning_path": str(parsed.get("learning_path", "")).strip() or (
                    f"Review core fundamentals of {topic} with targeted practice."
                )
            }
    except Exception as e:
        logger.info(f"AI diagnostic fallback used for {topic}: {str(e)}")

    # Deterministic fallback based on question content
    extracted_concepts = []
    for item in missed_items[:4]:
        text = item.get('question_text', '')
        # Extract title words or key noun phrases
        words = [w.strip('?,.:;') for w in text.split() if len(w) > 5 and w.isalpha()]
        if words:
            concept_candidate = " ".join(words[:2]).title()
            if concept_candidate not in extracted_concepts:
                extracted_concepts.append(concept_candidate)

    if not extracted_concepts:
        extracted_concepts = [
            f"{topic} Fundamental Principles",
            f"{topic} Nuanced Applications & Edge Cases"
        ]

    return {
        "weak_sub_concepts": extracted_concepts[:3],
        "learning_path": f"Focus revision on foundational theorems and distractor analysis in {topic}. Schedule a 2-day spaced retest to verify memory retention."
    }
