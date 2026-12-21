# AI StudyMate

### AI-Powered Learning Companion

AI StudyMate is an AI-powered web application designed to help students learn effectively using their study materials.

Students can upload PDF documents, ask questions based on their content, understand difficult topics, generate summaries, practice quizzes, and track their learning progress.

## Project Features

1. **PDF Document Processing** – Upload and extract content from study PDFs.
2. **Document-Based Q&A** – Ask questions and receive answers based on uploaded documents with source references.
3. **Explanations & Summaries** – Understand difficult concepts and generate summaries.
4. **Quizzes & Flashcards** – Practice and improve learning through interactive activities.
5. **Learning Progress Tracking** – Monitor quiz results and identify areas for improvement.
6. **Grounded AI Responses** – Generate answers based on document content and indicate when information is unavailable.

## Technologies Used

- **Frontend:** React, TypeScript, Tailwind CSS
- **Backend:** Python, FastAPI
- **PDF Processing:** PyMuPDF
- **Embeddings:** Sentence Transformers
- **Vector Database:** ChromaDB
- **AI Integration:** Google Gemini API
- **Planned Database:** PostgreSQL

## Project Structure

```text
AI-StudyMate/
│
├── frontend/
├── backend/
├── docs/
├── tests/
├── .env.example
├── .gitignore
└── README.md
```

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/asha-006/AI-StudyMate.git
cd AI-StudyMate
```

### 2. Run the Backend

```bash
python -m venv venv
```

Activate the virtual environment and install the required dependencies.

Configure your Gemini API key in the `.env` file.

Start the backend:

```bash
python -m uvicorn backend.app.main:app --reload
```

### 3. Run the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the application at:

http://localhost:5173


## Author

**Asha**

GitHub: https://github.com/asha-006

LinkedIn: https://linkedin.com/in/asha-ai-engineer

---

*AI StudyMate – Making Learning Smarter and Easier.*