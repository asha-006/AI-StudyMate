
import os
from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY not found in .env file")

client = genai.Client(api_key=api_key)


def generate_summary(document_text: str) -> str:
    """
    Generate a simple and structured summary
    from the uploaded study document.
    """

    if not document_text.strip():
        return "No text available to summarize."

    prompt = f"""
    You are an AI study assistant.

    Create a clear and student-friendly summary
    using only the information in the provided document.

    Include:
    1. Main Topic
    2. Important Concepts
    3. Key Points
    4. Short Conclusion

    Use simple English.
    Do not add information that is not present
    in the document.

    Document:
    {document_text}
    """

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    return response.text or "Unable to generate summary."
