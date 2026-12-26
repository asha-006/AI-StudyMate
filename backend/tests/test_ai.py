
import pymupdf


def create_test_user(client):
    client.post(
        "/auth/signup",
        json={
            "full_name": "AI Test User",
            "email": "ai_test@example.com",
            "password": "TestPassword123"
        }
    )

    login = client.post(
        "/auth/login",
        json={
            "email": "ai_test@example.com",
            "password": "TestPassword123"
        }
    )

    return login.json()["access_token"]


def create_test_pdf():
    pdf = pymupdf.open()

    page = pdf.new_page()
    page.insert_text(
        (50, 50),
        "Artificial Intelligence and Machine Learning"
    )

    content = pdf.tobytes()
    pdf.close()

    return content


def test_ask_ai_success(client, monkeypatch):
    token = create_test_user(client)

    monkeypatch.setattr(
        "backend.app.main.answer_question",
        lambda question, user_id: {
            "answer": "Artificial Intelligence enables machines to perform intelligent tasks.",
            "sources": [
                {
                    "filename": "AI_Notes.pdf",
                    "page_number": 1
                }
            ]
        }
    )

    response = client.post(
        "/ask",
        headers={"Authorization": f"Bearer {token}"},
        json={"question": "What is Artificial Intelligence?"}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["success"] is True
    assert "Artificial Intelligence" in data["answer"]
    assert len(data["sources"]) == 1


def test_ask_ai_empty_question(client):
    token = create_test_user(client)

    response = client.post(
        "/ask",
        headers={"Authorization": f"Bearer {token}"},
        json={"question": "   "}
    )

    assert response.status_code == 400


def test_ask_ai_requires_login(client):
    response = client.post(
        "/ask",
        json={"question": "What is AI?"}
    )

    assert response.status_code == 401


def test_summary_success(client, monkeypatch):
    token = create_test_user(client)

    monkeypatch.setattr(
        "backend.app.main.generate_summary",
        lambda text: "This PDF explains Artificial Intelligence."
    )

    response = client.post(
        "/summarize",
        headers={"Authorization": f"Bearer {token}"},
        files={
            "file": (
                "test.pdf",
                create_test_pdf(),
                "application/pdf"
            )
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["success"] is True
    assert data["filename"] == "test.pdf"
    assert data["total_pages"] == 1
    assert "Artificial Intelligence" in data["summary"]


def test_summary_requires_login(client):
    response = client.post(
        "/summarize",
        files={
            "file": (
                "test.pdf",
                create_test_pdf(),
                "application/pdf"
            )
        }
    )

    assert response.status_code == 401


def test_quiz_success(client, monkeypatch):
    token = create_test_user(client)

    mock_questions = [
        {
            "question": "What is AI?",
            "options": ["A", "B", "C", "D"],
            "answer": "A"
        }
    ]

    monkeypatch.setattr(
        "backend.app.main.generate_quiz",
        lambda text, num_questions=5: mock_questions
    )

    response = client.post(
        "/quiz",
        headers={"Authorization": f"Bearer {token}"},
        files={
            "file": (
                "test.pdf",
                create_test_pdf(),
                "application/pdf"
            )
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["success"] is True
    assert data["filename"] == "test.pdf"
    assert data["total_pages"] == 1
    assert data["total_questions"] == 1
    assert len(data["questions"]) == 1


def test_quiz_requires_login(client):
    response = client.post(
        "/quiz",
        files={
            "file": (
                "test.pdf",
                create_test_pdf(),
                "application/pdf"
            )
        }
    )

    assert response.status_code == 401


def test_flashcards_success(client, monkeypatch):
    token = create_test_user(client)

    mock_flashcards = [
        {
            "question": "What is AI?",
            "answer": "Artificial Intelligence"
        }
    ]

    monkeypatch.setattr(
        "backend.app.main.generate_flashcards",
        lambda text, num_cards=10: mock_flashcards
    )

    response = client.post(
        "/flashcards",
        headers={"Authorization": f"Bearer {token}"},
        files={
            "file": (
                "test.pdf",
                create_test_pdf(),
                "application/pdf"
            )
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["success"] is True
    assert data["filename"] == "test.pdf"
    assert data["total_pages"] == 1
    assert data["total_flashcards"] == 1
    assert len(data["flashcards"]) == 1


def test_flashcards_requires_login(client):
    response = client.post(
        "/flashcards",
        files={
            "file": (
                "test.pdf",
                create_test_pdf(),
                "application/pdf"
            )
        }
    )

    assert response.status_code == 401
