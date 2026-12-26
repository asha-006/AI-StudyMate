
import os

from sqlalchemy import (
    create_engine,
    Column,
    Integer,
    String,
    DateTime
)
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is missing from .env")

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


class ProgressActivity(Base):
    __tablename__ = "progress_activities"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)
    activity_type = Column(String, nullable=False)
    description = Column(String, nullable=False)
    score = Column(Integer, nullable=True)
    total = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


def init_db():
    Base.metadata.create_all(bind=engine)


def log_activity(
    user_id,
    activity_type,
    description,
    score=None,
    total=None
):
    db = SessionLocal()

    try:
        activity = ProgressActivity(
            user_id=user_id,
            activity_type=activity_type,
            description=description,
            score=score,
            total=total
        )

        db.add(activity)
        db.commit()

    finally:
        db.close()
