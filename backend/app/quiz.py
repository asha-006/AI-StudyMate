
import os
import json
import re

from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY not found in .env file")

client = genai.Client(api_key=api_key)


def generate_quiz(document_text: str, num_questions: int = 5):
    """
    Generate multiple-choice questions from study material.
    """

    if not document_text.strip():
        raise ValueError("No document text available.")

    prompt = f"""
    You are an AI educational quiz generator.

    Create exactly {num_questions} multiple-choice questions
    using only the information in the provided document.

    Return the result in valid JSON format:

    {{
      "questions": [
        {{
          "question": "Question text",
          "options": {{
            "A": "Option 1",
            "B": "Option 2",
            "C": "Option 3",
            "D": "Option 4"
          }},
          "correct_answer": "A",
          "explanation": "Short explanation"
        }}
      ]
    }}

    Rules:
    - Each question must have four options.
    - Only one option must be correct.
    - Use simple English.
    - Do not add information outside the document.
    - Return JSON only.

    Document:
    {document_text}
    """

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    response_text = response.text or ""

    # Remove Markdown code fences if present
    response_text = re.sub(
        r"^```(?:json)?\s*|\s*```$",
        "",
        response_text.strip(),
        flags=re.IGNORECASE
    )

    try:
        quiz_data = json.loads(response_text)
    except json.JSONDecodeError as error:
        raise ValueError("Gemini returned an invalid quiz format.") from error

    questions = quiz_data.get("questions", [])

    if len(questions) != num_questions:
        raise ValueError("Unable to generate the requested number of questions.")

    for question in questions:
        if not all(key in question for key in (
            "question", "options", "correct_answer", "explanation"
        )):
            raise ValueError("Generated quiz contains incomplete questions.")

        if set(question["options"].keys()) != {"A", "B", "C", "D"}:
            raise ValueError("Each question must contain four options.")

        if question["correct_answer"] not in {"A", "B", "C", "D"}:
            raise ValueError("Invalid correct answer.")

    return questions
