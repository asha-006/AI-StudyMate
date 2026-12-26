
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


def generate_flashcards(document_text: str, num_cards: int = 10):

    if not document_text.strip():
        raise ValueError("No document text available.")

    prompt = f"""
    You are an AI educational flashcard generator.

    Create exactly {num_cards} flashcards using only the
    information in the provided document.

    Return valid JSON in this format:

    {{
      "flashcards": [
        {{
          "question": "What is Artificial Intelligence?",
          "answer": "Artificial Intelligence is..."
        }}
      ]
    }}

    Rules:
    - Create clear and useful study questions.
    - Keep answers short and easy to understand.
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

    response_text = re.sub(
        r"^```(?:json)?\s*|\s*```$",
        "",
        response_text.strip(),
        flags=re.IGNORECASE
    )

    try:
        flashcard_data = json.loads(response_text)
    except json.JSONDecodeError as error:
        raise ValueError(
            "Gemini returned an invalid flashcard format."
        ) from error

    flashcards = flashcard_data.get("flashcards", [])

    if len(flashcards) != num_cards:
        raise ValueError(
            "Unable to generate the requested number of flashcards."
        )

    for card in flashcards:
        if not card.get("question") or not card.get("answer"):
            raise ValueError("Generated flashcard is incomplete.")

    return flashcards
