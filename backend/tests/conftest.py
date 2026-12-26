
from dotenv import load_dotenv

load_dotenv()

import pytest

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from backend.app.progress import Base
from backend.app import progress
from backend.app.auth import User
from backend.app.documents import Document
from backend.app.progress import ProgressActivity
from backend.app import main


test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=test_engine
)


@pytest.fixture
def db_session():

    Base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()

    try:
        yield db

    finally:
        db.close()
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def client(db_session, monkeypatch):

    monkeypatch.setattr(
        main,
        "SessionLocal",
        TestingSessionLocal
    )

    monkeypatch.setattr(
        progress,
        "SessionLocal",
        TestingSessionLocal
    )

    original_startup = main.startup_event

    if original_startup in main.app.router.on_startup:
        main.app.router.on_startup.remove(original_startup)

    try:

        with TestClient(main.app) as test_client:
            yield test_client

    finally:

        main.app.dependency_overrides.clear()

        if original_startup not in main.app.router.on_startup:
            main.app.router.on_startup.append(original_startup)
