
def test_delete_document_success(
    client,
    db_session,
    monkeypatch,
    tmp_path
):
    from backend.app.documents import Document

    deleted_embeddings = []

    monkeypatch.setattr(
        "backend.app.main.delete_document_embeddings",
        lambda user_id, upload_id: deleted_embeddings.append(
            (user_id, upload_id)
        )
    )

    # Create test account
    client.post(
        "/auth/signup",
        json={
            "full_name": "Delete Test",
            "email": "deletetest@example.com",
            "password": "TestPassword123"
        }
    )

    login = client.post(
        "/auth/login",
        json={
            "email": "deletetest@example.com",
            "password": "TestPassword123"
        }
    )

    token = login.json()["access_token"]

    # Create temporary PDF
    pdf_file = tmp_path / "test_document.pdf"
    pdf_file.write_bytes(b"temporary test PDF")

    # Add document to test database
    document = Document(
        user_id=1,
        original_filename="test_document.pdf",
        stored_filename="test_document.pdf",
        file_path=str(pdf_file),
        upload_id="test-upload-123",
        total_pages=1,
        total_chunks=1,
        stored_chunks=1
    )

    db_session.add(document)
    db_session.commit()

    document_id = document.id

    db_session.close()

    # Delete document
    response = client.delete(
        f"/documents/{document_id}",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 200
    assert response.json()["success"] is True

    # Verify temporary PDF deleted
    assert not pdf_file.exists()

    # Verify embedding deletion
    assert deleted_embeddings == [
        ("1", "test-upload-123")
    ]


def test_delete_other_users_document(
    client,
    db_session,
    monkeypatch,
    tmp_path
):
    from backend.app.documents import Document

    deleted_embeddings = []

    monkeypatch.setattr(
        "backend.app.main.delete_document_embeddings",
        lambda user_id, upload_id: deleted_embeddings.append(
            upload_id
        )
    )

    # Create document owner
    client.post(
        "/auth/signup",
        json={
            "full_name": "Owner",
            "email": "owner@example.com",
            "password": "TestPassword123"
        }
    )

    owner_login = client.post(
        "/auth/login",
        json={
            "email": "owner@example.com",
            "password": "TestPassword123"
        }
    )

    # Create another user
    client.post(
        "/auth/signup",
        json={
            "full_name": "Other User",
            "email": "other@example.com",
            "password": "TestPassword123"
        }
    )

    other_login = client.post(
        "/auth/login",
        json={
            "email": "other@example.com",
            "password": "TestPassword123"
        }
    )

    other_token = other_login.json()["access_token"]

    # Create temporary PDF
    pdf_file = tmp_path / "owner_document.pdf"
    pdf_file.write_bytes(b"temporary test PDF")

    # Insert owner's document
    document = Document(
        user_id=1,
        original_filename="owner_document.pdf",
        stored_filename="owner_document.pdf",
        file_path=str(pdf_file),
        upload_id="owner-upload-123",
        total_pages=1,
        total_chunks=1,
        stored_chunks=1
    )

    db_session.add(document)
    db_session.commit()

    document_id = document.id

    db_session.close()

    # Other user tries to delete owner's document
    response = client.delete(
        f"/documents/{document_id}",
        headers={
            "Authorization": f"Bearer {other_token}"
        }
    )

    assert response.status_code == 404

    # Verify owner's file and embeddings remain untouched
    assert pdf_file.exists()
    assert deleted_embeddings == []
