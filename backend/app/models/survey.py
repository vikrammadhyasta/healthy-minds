import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Participant(Base):
    __tablename__ = "participants"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    participant_code = Column(String(32), unique=True, nullable=False, index=True)
    study_area = Column(String(32), nullable=False)
    language = Column(String(16), nullable=False, default="en")
    consent_accepted = Column(Boolean, nullable=False, default=False)
    status = Column(String(24), nullable=False, default="completed")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    completed_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    demographics = relationship("SocioDemographic", back_populates="participant", uselist=False, cascade="all, delete-orphan")
    gds15 = relationship("Gds15Response", back_populates="participant", uselist=False, cascade="all, delete-orphan")
    gad7 = relationship("Gad7Response", back_populates="participant", uselist=False, cascade="all, delete-orphan")
    somatic = relationship("SomaticResponse", back_populates="participant", uselist=False, cascade="all, delete-orphan")
    digital_literacy = relationship("DigitalLiteracyResponse", back_populates="participant", uselist=False, cascade="all, delete-orphan")
    app_feedback = relationship("AppFeedbackResponse", back_populates="participant", uselist=False, cascade="all, delete-orphan")
    scores = relationship("CalculatedScore", back_populates="participant", uselist=False, cascade="all, delete-orphan")


class SocioDemographic(Base):
    __tablename__ = "socio_demographics"
    __table_args__ = (CheckConstraint("age >= 50 AND age <= 120", name="ck_age_range"),)

    id = Column(Integer, primary_key=True, index=True)
    participant_id = Column(UUID(as_uuid=True), ForeignKey("participants.id", ondelete="CASCADE"), unique=True, nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String(32), nullable=False)
    marital_status = Column(String(48), nullable=False)
    education = Column(String(64), nullable=False)
    religion = Column(String(32), nullable=False)
    employment = Column(String(32), nullable=False)
    monthly_household_income = Column(BigInteger, nullable=False)
    family_type = Column(String(48), nullable=False)
    living_arrangement = Column(String(48), nullable=False)
    health_insurance = Column(String(16), nullable=False)
    diagnosed_medical_condition = Column(String(16), nullable=False)

    participant = relationship("Participant", back_populates="demographics")


class Gds15Response(Base):
    __tablename__ = "gds15_responses"

    id = Column(Integer, primary_key=True, index=True)
    participant_id = Column(UUID(as_uuid=True), ForeignKey("participants.id", ondelete="CASCADE"), unique=True, nullable=False)
    q1 = Column(Boolean, nullable=False)
    q2 = Column(Boolean, nullable=False)
    q3 = Column(Boolean, nullable=False)
    q4 = Column(Boolean, nullable=False)
    q5 = Column(Boolean, nullable=False)
    q6 = Column(Boolean, nullable=False)
    q7 = Column(Boolean, nullable=False)
    q8 = Column(Boolean, nullable=False)
    q9 = Column(Boolean, nullable=False)
    q10 = Column(Boolean, nullable=False)
    q11 = Column(Boolean, nullable=False)
    q12 = Column(Boolean, nullable=False)
    q13 = Column(Boolean, nullable=False)
    q14 = Column(Boolean, nullable=False)
    q15 = Column(Boolean, nullable=False)

    participant = relationship("Participant", back_populates="gds15")


class Gad7Response(Base):
    __tablename__ = "gad7_responses"

    id = Column(Integer, primary_key=True, index=True)
    participant_id = Column(UUID(as_uuid=True), ForeignKey("participants.id", ondelete="CASCADE"), unique=True, nullable=False)
    q1 = Column(Integer, nullable=False)
    q2 = Column(Integer, nullable=False)
    q3 = Column(Integer, nullable=False)
    q4 = Column(Integer, nullable=False)
    q5 = Column(Integer, nullable=False)
    q6 = Column(Integer, nullable=False)
    q7 = Column(Integer, nullable=False)

    participant = relationship("Participant", back_populates="gad7")


class SomaticResponse(Base):
    __tablename__ = "somatic_responses"

    id = Column(Integer, primary_key=True, index=True)
    participant_id = Column(UUID(as_uuid=True), ForeignKey("participants.id", ondelete="CASCADE"), unique=True, nullable=False)
    q1 = Column(Integer, nullable=False)
    q2 = Column(Integer, nullable=False)
    q3 = Column(Integer, nullable=False)
    q4 = Column(Integer, nullable=False)
    q5 = Column(Integer, nullable=False)
    q6 = Column(Integer, nullable=False)
    q7 = Column(Integer, nullable=False)
    q8 = Column(Integer, nullable=False)

    participant = relationship("Participant", back_populates="somatic")


class DigitalLiteracyResponse(Base):
    __tablename__ = "digital_literacy_responses"

    id = Column(Integer, primary_key=True, index=True)
    participant_id = Column(UUID(as_uuid=True), ForeignKey("participants.id", ondelete="CASCADE"), unique=True, nullable=False)
    answers_json = Column(JSON, nullable=False)

    participant = relationship("Participant", back_populates="digital_literacy")


class AppFeedbackResponse(Base):
    __tablename__ = "app_feedback_responses"

    id = Column(Integer, primary_key=True, index=True)
    participant_id = Column(UUID(as_uuid=True), ForeignKey("participants.id", ondelete="CASCADE"), unique=True, nullable=False)
    q1 = Column(Integer, nullable=False)
    q2 = Column(Integer, nullable=False)
    q3 = Column(Integer, nullable=False)
    q4 = Column(Integer, nullable=False)
    q5 = Column(Integer, nullable=False)
    q6 = Column(Integer, nullable=False)
    q7 = Column(Integer, nullable=False)
    q8 = Column(Integer, nullable=False)
    q9 = Column(Integer, nullable=False)
    q10 = Column(Integer, nullable=False)
    q11 = Column(Integer, nullable=False)
    q12 = Column(Integer, nullable=False)

    participant = relationship("Participant", back_populates="app_feedback")


class CalculatedScore(Base):
    __tablename__ = "calculated_scores"

    id = Column(Integer, primary_key=True, index=True)
    participant_id = Column(UUID(as_uuid=True), ForeignKey("participants.id", ondelete="CASCADE"), unique=True, nullable=False)
    gds15_score = Column(Integer, nullable=False)
    gad7_score = Column(Integer, nullable=False)
    somatic_score = Column(Integer, nullable=False)

    participant = relationship("Participant", back_populates="scores")
