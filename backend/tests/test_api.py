
def test_home_api(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["status"] == "Running successfully"


def test_health_api(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_signup_success(client):
    response = client.post(
        "/auth/signup",
        json={
            "full_name": "Test Student",
            "email": "student@example.com",
            "password": "TestPassword123"
        }
    )

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["user"]["email"] == "student@example.com"


def test_signup_duplicate_email(client):
    payload = {
        "full_name": "Test Student",
        "email": "student@example.com",
        "password": "TestPassword123"
    }

    client.post("/auth/signup", json=payload)

    response = client.post("/auth/signup", json=payload)

    assert response.status_code == 409


def test_signup_invalid_email(client):
    response = client.post(
        "/auth/signup",
        json={
            "full_name": "Test Student",
            "email": "invalid-email",
            "password": "TestPassword123"
        }
    )

    assert response.status_code == 400


def test_signup_short_password(client):
    response = client.post(
        "/auth/signup",
        json={
            "full_name": "Test Student",
            "email": "student@example.com",
            "password": "123"
        }
    )

    assert response.status_code == 400


def test_login_success(client):
    signup = client.post(
        "/auth/signup",
        json={
            "full_name": "Test Student",
            "email": "student@example.com",
            "password": "TestPassword123"
        }
    )

    assert signup.status_code == 200

    response = client.post(
        "/auth/login",
        json={
            "email": "student@example.com",
            "password": "TestPassword123"
        }
    )

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert "access_token" in response.json()


def test_login_wrong_password(client):
    client.post(
        "/auth/signup",
        json={
            "full_name": "Test Student",
            "email": "student@example.com",
            "password": "TestPassword123"
        }
    )

    response = client.post(
        "/auth/login",
        json={
            "email": "student@example.com",
            "password": "WrongPassword123"
        }
    )

    assert response.status_code == 401


def test_login_unknown_user(client):
    response = client.post(
        "/auth/login",
        json={
            "email": "unknown@example.com",
            "password": "TestPassword123"
        }
    )

    assert response.status_code == 401

def test_profile_api(client):
    client.post(
        "/auth/signup",
        json={
            "full_name": "Test Student",
            "email": "student@example.com",
            "password": "TestPassword123"
        }
    )

    login = client.post(
        "/auth/login",
        json={
            "email": "student@example.com",
            "password": "TestPassword123"
        }
    )

    token = login.json()["access_token"]

    response = client.get(
        "/auth/me",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["user"]["email"] == "student@example.com"