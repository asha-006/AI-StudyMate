
from backend.app.documents import Document


def create_document(
    db_session,
    user_id,
    filename,
    upload_id
):
    document = Document(
        user_id=user_id,
        original_filename=filename,
        stored_filename=filename,
        file_path=f"uploads/{filename}",
        upload_id=upload_id,
        total_pages=2,
        total_chunks=5,
        stored_chunks=5
    )

    db_session.add(document)
    db_session.commit()

    return document


def create_user(client, name, email):
    client.post(
        "/auth/signup",
        json={
            "full_name": name,
            "email": email,
            "password": "TestPassword123"
        }
    )

    response = client.post(
        "/auth/login",
        json={
            "email": email,
            "password": "TestPassword123"
        }
    )

    return response.json()["access_token"]


def test_list_own_documents(
    client,
    db_session
):
    token = create_user(
        client,
        "Document User",
        "documents@example.com"
    )

    create_document(
        db_session,
        1,
        "AI_Notes.pdf",
        "upload-001"
    )

    response = client.get(
        "/documents",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["success"] is True
    assert len(data["documents"]) == 1
    assert data["documents"][0]["filename"] == "AI_Notes.pdf"
    assert data["documents"][0]["total_pages"] == 2


def test_hide_other_users_documents(
    client,
    db_session
):
    create_user(
        client,
        "Owner",
        "owner_docs@example.com"
    )

    other_token = create_user(
        client,
        "Other User",
        "other_docs@example.com"
    )

    create_document(
        db_session,
        1,
        "Private_Notes.pdf",
        "private-upload"
    )

    response = client.get(
        "/documents",
        headers={
            "Authorization": f"Bearer {other_token}"
        }
    )

    assert response.status_code == 200
    assert response.json()["documents"] == []


def test_documents_require_login(client):

    response = client.get("/documents")

    assert response.status_code == 401
