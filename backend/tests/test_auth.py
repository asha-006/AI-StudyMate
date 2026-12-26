from dotenv import load_dotenv

# Load project environment variables first
load_dotenv()

from backend.app.auth import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token
)


def test_password_hashing():
    password = "TestPassword123"
    hashed = hash_password(password)

    assert hashed != password
    assert verify_password(password, hashed)


def test_wrong_password():
    hashed = hash_password("CorrectPassword123")

    assert not verify_password("WrongPassword123", hashed)


def test_access_token_creation():
    token = create_access_token(1)

    assert isinstance(token, str)
    assert len(token) > 0


def test_valid_access_token():
    token = create_access_token(123)

    assert verify_access_token(token) == 123


def test_invalid_access_token():
    assert verify_access_token("invalid-token") is None