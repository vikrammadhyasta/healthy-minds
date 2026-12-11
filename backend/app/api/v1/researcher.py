from io import BytesIO
from typing import Literal
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_researcher_role
from app.models import Participant

router = APIRouter(
    prefix="/api/v1/researcher",
    tags=["researcher"],
    dependencies=[Depends(require_researcher_role(("researcher", "admin", "pi")))],
)

EXPORT_COLUMNS = [
    "participant_id",
    "study_area",
    "submitted_at",
    "age",
    "gender",
    "marital_status",
    "education",
    "religion",
    "employment",
    "monthly_household_income",
    "family_type",
    "living_arrangement",
    "health_insurance",
    "diagnosed_medical_condition",
    "gds15_score",
    "gad7_score",
    "somatic_score",
    *[f"gds15_q{i}" for i in range(1, 16)],
    *[f"gad7_q{i}" for i in range(1, 8)],
    *[f"somatic_q{i}" for i in range(1, 9)],
    *[f"feedback_q{i}" for i in range(1, 13)],
]


@router.get("/summary")
def get_summary(db: Session = Depends(get_db)):
    participants = db.query(Participant).all()
    total = len(participants)
    by_area = {"Alevoor": 0, "Kadekar": 0, "Kaup": 0}
    gds_scores, gad_scores, som_scores = [], [], []

    for p in participants:
        if p.study_area in by_area:
            by_area[p.study_area] += 1
        if p.scores:
            gds_scores.append(p.scores.gds15_score)
            gad_scores.append(p.scores.gad7_score)
            som_scores.append(p.scores.somatic_score)

    return {
        "total_participants": total,
        "by_study_area": by_area,
        "average_gds15_score": round(sum(gds_scores) / len(gds_scores), 2) if gds_scores else 0.0,
        "average_gad7_score": round(sum(gad_scores) / len(gad_scores), 2) if gad_scores else 0.0,
        "average_somatic_score": round(sum(som_scores) / len(som_scores), 2) if som_scores else 0.0,
    }


@router.get("/participants")
def list_participants(
    study_area: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Participant)
    if study_area and study_area != "All":
        query = query.filter(Participant.study_area == study_area)
    if search and search.strip():
        query = query.filter(Participant.participant_code.ilike(f"%{search.strip()}%"))

    rows = []
    for p in query.order_by(Participant.completed_at.desc()).all():
        rows.append(
            {
                "participant_id": p.participant_code,
                "study_area": p.study_area,
                "age": p.demographics.age if p.demographics else None,
                "gender": p.demographics.gender if p.demographics else None,
                "gds15_score": p.scores.gds15_score if p.scores else None,
                "gad7_score": p.scores.gad7_score if p.scores else None,
                "somatic_score": p.scores.somatic_score if p.scores else None,
                "submitted_at": p.completed_at.isoformat() if p.completed_at else None,
            }
        )
    return {"participants": rows}


@router.get("/participants/{participant_code}")
def get_participant_detail(participant_code: str, db: Session = Depends(get_db)):
    p = db.query(Participant).filter(Participant.participant_code == participant_code.strip().upper()).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Participant not found")

    return {
        "participant_id": p.participant_code,
        "study_area": p.study_area,
        "submitted_at": p.completed_at.isoformat() if p.completed_at else None,
        "demographics": {
            "age": p.demographics.age,
            "gender": p.demographics.gender,
            "marital_status": p.demographics.marital_status,
            "education": p.demographics.education,
            "religion": p.demographics.religion,
            "employment": p.demographics.employment,
            "monthly_household_income": p.demographics.monthly_household_income,
            "family_type": p.demographics.family_type,
            "living_arrangement": p.demographics.living_arrangement,
            "health_insurance": p.demographics.health_insurance,
            "diagnosed_medical_condition": p.demographics.diagnosed_medical_condition,
        }
        if p.demographics
        else None,
        "scores": {
            "gds15_score": p.scores.gds15_score,
            "gad7_score": p.scores.gad7_score,
            "somatic_score": p.scores.somatic_score,
        }
        if p.scores
        else None,
        "gds15": {f"q{i}": getattr(p.gds15, f"q{i}") for i in range(1, 16)} if p.gds15 else None,
        "gad7": {f"q{i}": getattr(p.gad7, f"q{i}") for i in range(1, 8)} if p.gad7 else None,
        "somatic": {f"q{i}": getattr(p.somatic, f"q{i}") for i in range(1, 9)} if p.somatic else None,
        "digital_literacy": p.digital_literacy.answers_json if p.digital_literacy else None,
        "app_feedback": {f"q{i}": getattr(p.app_feedback, f"q{i}") for i in range(1, 13)} if p.app_feedback else None,
    }


@router.get("/export")
def export_participants(
    format: Literal["csv", "xlsx"] = Query("csv"),
    db: Session = Depends(get_db),
):
    participants = db.query(Participant).order_by(Participant.completed_at.asc()).all()
    records = []

    for p in participants:
        row = {
            "participant_id": p.participant_code,
            "study_area": p.study_area,
            "submitted_at": p.completed_at.isoformat() if p.completed_at else "",
            "age": p.demographics.age if p.demographics else None,
            "gender": p.demographics.gender if p.demographics else "",
            "marital_status": p.demographics.marital_status if p.demographics else "",
            "education": p.demographics.education if p.demographics else "",
            "religion": p.demographics.religion if p.demographics else "",
            "employment": p.demographics.employment if p.demographics else "",
            "monthly_household_income": p.demographics.monthly_household_income if p.demographics else None,
            "family_type": p.demographics.family_type if p.demographics else "",
            "living_arrangement": p.demographics.living_arrangement if p.demographics else "",
            "health_insurance": p.demographics.health_insurance if p.demographics else "",
            "diagnosed_medical_condition": p.demographics.diagnosed_medical_condition if p.demographics else "",
            "gds15_score": p.scores.gds15_score if p.scores else None,
            "gad7_score": p.scores.gad7_score if p.scores else None,
            "somatic_score": p.scores.somatic_score if p.scores else None,
        }
        if p.gds15:
            for i in range(1, 16):
                row[f"gds15_q{i}"] = getattr(p.gds15, f"q{i}")
        if p.gad7:
            for i in range(1, 8):
                row[f"gad7_q{i}"] = getattr(p.gad7, f"q{i}")
        if p.somatic:
            for i in range(1, 9):
                row[f"somatic_q{i}"] = getattr(p.somatic, f"q{i}")
        if p.app_feedback:
            for i in range(1, 13):
                row[f"feedback_q{i}"] = getattr(p.app_feedback, f"q{i}")
        records.append(row)

    df = pd.DataFrame(records, columns=EXPORT_COLUMNS)

    if format == "xlsx":
        buffer = BytesIO()
        with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="participants")
        buffer.seek(0)
        return StreamingResponse(
            buffer,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": "attachment; filename=healthy_minds_responses.xlsx",
                "Access-Control-Expose-Headers": "Content-Disposition",
            },
        )

    csv_bytes = df.to_csv(index=False).encode("utf-8")
    return StreamingResponse(
        BytesIO(csv_bytes),
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=healthy_minds_responses.csv",
            "Access-Control-Expose-Headers": "Content-Disposition",
        },
    )
