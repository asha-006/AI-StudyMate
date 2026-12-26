
from pathlib import Path
from uuid import uuid4
import re

import pymupdf
from dotenv import load_dotenv
from fastapi import (
    FastAPI,
    HTTPException,
    UploadFile,
    File,
    Depends
)
from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Load environment variables
load_dotenv()

from backend.app.qa import answer_question
from backend.app.chunking import split_text_into_chunks
from backend.app.embeddings import generate_embeddings
from backend.app.vector_store import (
    store_embeddings,
    delete_document_embeddings
)
from backend.app.summarizer import generate_summary
from backend.app.quiz import generate_quiz
from backend.app.flashcards import generate_flashcards

from backend.app.auth import (
    User,
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token
)

from backend.app.progress import (
    init_db,
    log_activity,
    SessionLocal,
    ProgressActivity
)
from backend.app.documents import Document


app = FastAPI(
    title="AI StudyMate API",
    description="AI-powered learning companion backend",
    version="1.0.0"
)


# JWT AUTHENTICATION
security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    user_id = verify_access_token(token)

    if user_id is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token."
        )

    db = SessionLocal()

    try:
        user = db.query(User).filter(
            User.id == user_id
        ).first()

        if user is None:
            raise HTTPException(
                status_code=401,
                detail="User not found."
            )

        return user

    finally:
        db.close()


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


UPLOAD_DIR = Path("backend/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 15 * 1024 * 1024


class QuestionRequest(BaseModel):
    question: str


class QuizCompletionRequest(BaseModel):
    score: int
    total: int


class SignupRequest(BaseModel):
    full_name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


@app.on_event("startup")
def startup_event():
    init_db()


def extract_pdf_text(content: bytes):
    with pymupdf.open(
        stream=content,
        filetype="pdf"
    ) as pdf:

        document_text = "\n\n".join(
            f"Page {page_number}:\n{page.get_text()}"
            for page_number, page in enumerate(pdf, start=1)
        )

        total_pages = len(pdf)

    if not document_text.strip():
        raise HTTPException(
            status_code=400,
            detail="No readable text found in this PDF."
        )

    return document_text, total_pages


async def read_pdf(file: UploadFile):

    if (
        not file.filename
        or not file.filename.lower().endswith(".pdf")
    ):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid PDF file."
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded PDF is empty."
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="PDF size must not exceed 15 MB."
        )

    return content


# HOME API
@app.get("/")
def home():
    return {
        "message": "Welcome to AI StudyMate API",
        "status": "Running successfully"
    }


# HEALTH API
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "project": "AI StudyMate"
    }


# USER SIGNUP API
@app.post("/auth/signup")
def signup_user(request: SignupRequest):

    full_name = request.full_name.strip()
    email = request.email.strip().lower()
    password = request.password

    if not full_name:
        raise HTTPException(
            status_code=400,
            detail="Full name is required."
        )

    if not re.fullmatch(
        r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}",
        email
    ):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address."
        )

    if len(password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters."
        )

    db = SessionLocal()

    try:
        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists."
            )

        new_user = User(
            full_name=full_name,
            email=email,
            hashed_password=hash_password(password)
        )

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        return {
            "success": True,
            "message": "Account created successfully.",
            "user": {
                "id": new_user.id,
                "full_name": new_user.full_name,
                "email": new_user.email
            }
        }

    except HTTPException:
        raise

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to create account."
        ) from error

    finally:
        db.close()


# USER LOGIN API
@app.post("/auth/login")
def login_user(request: LoginRequest):

    email = request.email.strip().lower()
    password = request.password

    db = SessionLocal()

    try:
        user = db.query(User).filter(
            User.email == email
        ).first()

        if not user or not verify_password(
            password,
            user.hashed_password
        ):
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password."
            )

        access_token = create_access_token(user.id)

        return {
            "success": True,
            "message": "Login successful.",
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": user.id,
                "full_name": user.full_name,
                "email": user.email
            }
        }

    finally:
        db.close()


# USER PROFILE API
@app.get("/auth/me")
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return {
        "success": True,
        "user": {
            "id": current_user.id,
            "full_name": current_user.full_name,
            "email": current_user.email
        }
    }


# PDF UPLOAD API
@app.post("/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):

    try:
        content = await read_pdf(file)

        user_upload_dir = UPLOAD_DIR / str(current_user.id)
        user_upload_dir.mkdir(parents=True, exist_ok=True)

        safe_filename = f"{uuid4().hex}.pdf"
        file_path = user_upload_dir / safe_filename

        file_path.write_bytes(content)

        with pymupdf.open(file_path) as pdf:

            pages = [
                {
                    "text": page.get_text(),
                    "page_number": page_number
                }
                for page_number, page in enumerate(pdf, start=1)
            ]

        if not any(
            page["text"].strip()
            for page in pages
        ):
            raise HTTPException(
                status_code=400,
                detail="No readable text found in this PDF."
            )

        chunks = split_text_into_chunks(
            pages,
            filename=file.filename
        )

        embedded_chunks = generate_embeddings(chunks)

        # Generate unique ID for this PDF upload
        upload_id = uuid4().hex

        stored_count = store_embeddings(
            embedded_chunks,
            user_id=str(current_user.id),
            upload_id=upload_id
        )

        db = SessionLocal()

        try:
            document = Document(
                user_id=current_user.id,
                original_filename=file.filename,
                stored_filename=safe_filename,
                file_path=str(file_path),
                upload_id=upload_id,
                total_pages=len(pages),
                total_chunks=len(chunks),
                stored_chunks=stored_count
            )

            db.add(document)
            db.commit()

        except Exception:
            db.rollback()
            raise

        finally:
            db.close()

       
                

        log_activity(
            current_user.id,
            "upload",
            f"Uploaded PDF: {file.filename}"
        )

        return {
            "success": True,
            "message": "PDF uploaded and processed successfully.",
            "filename": file.filename,
            "total_pages": len(pages),
            "total_chunks": len(chunks),
            "stored_chunks": stored_count
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Unable to process this PDF. Please check backend logs."
        ) from error

    finally:
        await file.close()

# GET USER DOCUMENTS API
@app.get("/documents")
def get_user_documents(
    current_user: User = Depends(get_current_user)
):
    db = SessionLocal()

    try:
        documents = db.query(Document).filter(
            Document.user_id == current_user.id
        ).order_by(Document.created_at.desc()).all()

        return {
            "success": True,
            "documents": [
                {
                    "id": doc.id,
                    "filename": doc.original_filename,
                    "total_pages": doc.total_pages,
                    "total_chunks": doc.total_chunks,
                    "stored_chunks": doc.stored_chunks,
                    "created_at": doc.created_at
                }
                for doc in documents
            ]
        }

    finally:
        db.close()
# DELETE USER DOCUMENT API
@app.delete("/documents/{document_id}")
def delete_user_document(
    document_id: int,
    current_user: User = Depends(get_current_user)
):
    db = SessionLocal()

    try:
        document = db.query(Document).filter(
            Document.id == document_id,
            Document.user_id == current_user.id
        ).first()

        if document is None:
            raise HTTPException(
                status_code=404,
                detail="Document not found."
            )

        # Delete only this user's PDF embeddings
        delete_document_embeddings(
            user_id=str(current_user.id),
            upload_id=document.upload_id
        )

        # Delete physical PDF file
        file_path = Path(document.file_path)

        if file_path.exists():
            file_path.unlink()

        # Delete document database record
        db.delete(document)
        db.commit()

        return {
            "success": True,
            "message": "Document and its data deleted successfully."
        }

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()

        

        
# ASK AI API
@app.post("/ask")
def ask_ai(
    request: QuestionRequest,
    current_user: User = Depends(get_current_user)
):

    if not request.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty."
        )

    try:
        result = answer_question(
          request.question,
          user_id=str(current_user.id)
        )

        log_activity(
            current_user.id,
            "question",
            f"Asked: {request.question[:100]}"
        )

        return {
            "success": True,
            "answer": result["answer"],
            "sources": result["sources"]
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate AI response. Please check backend logs."
        ) from error


# PDF SUMMARY API
@app.post("/summarize")
async def summarize_pdf(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):

    try:
        content = await read_pdf(file)

        document_text, total_pages = extract_pdf_text(content)

        summary = generate_summary(document_text)

        log_activity(
            current_user.id,
            "summary",
            f"Generated summary: {file.filename}"
        )

        return {
            "success": True,
            "filename": file.filename,
            "total_pages": total_pages,
            "summary": summary
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate summary. Please check backend logs."
        ) from error

    finally:
        await file.close()


# QUIZ GENERATION API
@app.post("/quiz")
async def create_quiz(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):

    try:
        content = await read_pdf(file)

        document_text, total_pages = extract_pdf_text(content)

        questions = generate_quiz(
            document_text,
            num_questions=5
        )

        log_activity(
            current_user.id,
            "quiz_generated",
            f"Generated quiz: {file.filename}"
        )

        return {
            "success": True,
            "filename": file.filename,
            "total_pages": total_pages,
            "total_questions": len(questions),
            "questions": questions
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate quiz. Please check backend logs."
        ) from error

    finally:
        await file.close()


# FLASHCARD GENERATION API
@app.post("/flashcards")
async def create_flashcards(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):

    try:
        content = await read_pdf(file)

        document_text, total_pages = extract_pdf_text(content)

        flashcards = generate_flashcards(
            document_text,
            num_cards=10
        )

        log_activity(
            current_user.id,
            "flashcards_generated",
            f"Generated flashcards: {file.filename}"
        )

        return {
            "success": True,
            "filename": file.filename,
            "total_pages": total_pages,
            "total_flashcards": len(flashcards),
            "flashcards": flashcards
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate flashcards. Please check backend logs."
        ) from error

    finally:
        await file.close()


# QUIZ COMPLETION API
@app.post("/progress/quiz-completion")
def record_quiz_completion(
    request: QuizCompletionRequest,
    current_user: User = Depends(get_current_user)
):

    if (
        request.total <= 0
        or request.score < 0
        or request.score > request.total
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid quiz score."
        )

    log_activity(
        current_user.id,
        "quiz_completed",
        "Completed a quiz",
        score=request.score,
        total=request.total
    )

    return {
        "success": True,
        "message": "Quiz progress saved successfully."
    }


# FLASHCARD STUDIED API
@app.post("/progress/flashcard-studied")
def record_flashcard_studied(
    current_user: User = Depends(get_current_user)
):

    log_activity(
        current_user.id,
        "flashcard_studied",
        "Studied a flashcard"
    )

    return {
        "success": True,
        "message": "Flashcard progress saved successfully."
    }


# USER-SPECIFIC PROGRESS API
@app.get("/progress")
def get_progress(
    current_user: User = Depends(get_current_user)
):

    db = SessionLocal()

    try:
        activities = (
            db.query(ProgressActivity)
            .filter(
                ProgressActivity.user_id == current_user.id
            )
            .order_by(
                ProgressActivity.created_at.desc()
            )
            .all()
        )

        total_uploads = sum(
            1 for item in activities
            if item.activity_type == "upload"
        )

        total_questions = sum(
            1 for item in activities
            if item.activity_type == "question"
        )

        completed_quizzes = [
            item for item in activities
            if item.activity_type == "quiz_completed"
        ]

        total_quizzes = len(completed_quizzes)

        average_score = (
            round(
                sum(
                    (item.score / item.total) * 100
                    for item in completed_quizzes
                    if item.score is not None
                    and item.total is not None
                    and item.total > 0
                ) / total_quizzes,
                2
            )
            if total_quizzes else 0
        )

        total_flashcards = sum(
            1 for item in activities
            if item.activity_type == "flashcards_generated"
        )

        total_flashcards_studied = sum(
            1 for item in activities
            if item.activity_type == "flashcard_studied"
        )

        return {
            "success": True,
            "user_id": current_user.id,
            "total_uploads": total_uploads,
            "total_questions": total_questions,
            "completed_quizzes": total_quizzes,
            "average_score": average_score,
            "flashcard_sets_generated": total_flashcards,
            "flashcards_studied": total_flashcards_studied,
            "recent_activities": [
                {
                    "activity_type": item.activity_type,
                    "description": item.description,
                    "score": item.score,
                    "total": item.total,
                    "created_at": item.created_at.isoformat()
                }
                for item in activities[:10]
            ]
        }

    finally:
        db.close()
