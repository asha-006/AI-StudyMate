
import pymupdf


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


def test_upload_pdf_success(client, monkeypatch, tmp_path):

    # Create a temporary upload directory
    monkeypatch.setattr(
        "backend.app.main.UPLOAD_DIR",
        tmp_path
    )

    # Mock embedding generation
    monkeypatch.setattr(
        "backend.app.main.generate_embeddings",
        lambda chunks: chunks
    )

    # Mock ChromaDB storage
    monkeypatch.setattr(
        "backend.app.main.store_embeddings",
        lambda embedded_chunks, user_id, upload_id: len(embedded_chunks)
    )

    # Create test account
    client.post(
        "/auth/signup",
        json={
            "full_name": "Upload Test",
            "email": "uploadtest@example.com",
            "password": "TestPassword123"
        }
    )

    login = client.post(
        "/auth/login",
        json={
            "email": "uploadtest@example.com",
            "password": "TestPassword123"
        }
    )

    token = login.json()["access_token"]

    # Upload test PDF
    response = client.post(
        "/upload",
        headers={
            "Authorization": f"Bearer {token}"
        },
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
    assert data["total_chunks"] > 0
    assert data["stored_chunks"] > 0

    # Verify PDF was saved only in temporary test directory
    uploaded_files = list(tmp_path.rglob("*.pdf"))

    assert len(uploaded_files) == 1
