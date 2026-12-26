
import os
from dotenv import load_dotenv
from google import genai

from backend.app.retrieval import retrieve_relevant_chunks


# Load environment variables
load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError("GEMINI_API_KEY not found in .env file")


# Initialize Gemini client
client = genai.Client(api_key=API_KEY)


# Generate PDF-based answer
def answer_question(question, user_id):

    # Retrieve only this user's PDF content
    relevant_chunks = retrieve_relevant_chunks(
        question,
        user_id=user_id,
        top_k=5
    )

    if not relevant_chunks:
        return {
            "answer": "No relevant information found in the uploaded documents.",
            "sources": []
        }

    # Prepare document context
    context = ""

    for chunk in relevant_chunks:
        context += (
            f"\nSource: {chunk['filename']}, "
            f"Page: {chunk['page_number']}\n"
            f"Content: {chunk['text']}\n"
        )

    # Grounded prompt
    prompt = f"""
You are AI StudyMate, an educational AI assistant.

Answer the student's question using ONLY the provided PDF content.

Rules:
1. Do not use outside knowledge.
2. Do not invent facts.
3. If the answer is not available in the context, clearly say:
   "The uploaded documents do not contain enough information to answer this question."
4. Explain the answer in simple language.
5. Include source filename and page number.

PDF CONTEXT:
{context}

STUDENT QUESTION:
{question}

Provide a clear and accurate answer with source references.
"""

    # Call Gemini API
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    # Prepare unique source references
    sources = []

    for chunk in relevant_chunks:
        source = {
            "filename": chunk["filename"],
            "page_number": chunk["page_number"]
        }

        if source not in sources:
            sources.append(source)

    return {
        "answer": response.text,
        "sources": sources
    }
