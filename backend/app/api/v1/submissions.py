from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import (
    AppFeedbackResponse,
    CalculatedScore,
    DigitalLiteracyResponse,
    Gad7Response,
    Gds15Response,
    Participant,
    SocioDemographic,
    SomaticResponse,
)
from app.schemas.submission import SurveySubmissionCreate, SurveySubmissionResponse
from app.services.scoring import (
    calculate_gad7_score,
    calculate_gds15_score,
    calculate_somatic_score,
)

router = APIRouter(prefix="/api/v1/submissions", tags=["submissions"])


@router.post("", response_model=SurveySubmissionResponse, status_code=status.HTTP_201_CREATED)
def create_submission(payload: SurveySubmissionCreate, db: Session = Depends(get_db)):
    if not payload.consent_accepted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Participant consent is required before submitting survey data.",
        )

    info = payload.participant_info
    existing = db.query(Participant).filter(Participant.participant_code == info.participant_id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Participant ID '{info.participant_id}' already exists.",
        )

    gds_list = payload.mental_health.gds15
    gad_list = payload.mental_health.gad7
    som_list = payload.mental_health.somatic
    fb_list = payload.app_feedback.answers

    gds_score = calculate_gds15_score(gds_list)
    gad_score = calculate_gad7_score(gad_list)
    som_score = calculate_somatic_score(som_list)

    try:
        participant = Participant(
            participant_code=info.participant_id,
            study_area=info.study_area,
            language=payload.language,
            consent_accepted=True,
            status="completed",
        )
        db.add(participant)
        db.flush()

        db.add(
            SocioDemographic(
                participant_id=participant.id,
                age=info.age,
                gender=info.gender,
                marital_status=info.marital_status,
                education=info.education,
                religion=info.religion,
                employment=info.employment,
                monthly_household_income=info.monthly_household_income,
                family_type=info.family_type,
                living_arrangement=info.living_arrangement,
                health_insurance=info.health_insurance,
                diagnosed_medical_condition=info.medical_condition,
            )
        )
        db.add(
            Gds15Response(
                participant_id=participant.id,
                **{f"q{i + 1}": (gds_list[i] == "Yes") for i in range(15)},
            )
        )
        db.add(
            Gad7Response(
                participant_id=participant.id,
                **{f"q{i + 1}": gad_list[i] for i in range(7)},
            )
        )
        db.add(
            SomaticResponse(
                participant_id=participant.id,
                **{f"q{i + 1}": som_list[i] for i in range(8)},
            )
        )
        db.add(
            DigitalLiteracyResponse(
                participant_id=participant.id,
                answers_json=[item.model_dump() for item in payload.digital_literacy.answers],
            )
        )
        db.add(
            AppFeedbackResponse(
                participant_id=participant.id,
                **{f"q{i + 1}": fb_list[i] for i in range(12)},
            )
        )
        db.add(
            CalculatedScore(
                participant_id=participant.id,
                gds15_score=gds_score,
                gad7_score=gad_score,
                somatic_score=som_score,
            )
        )

        db.commit()
        db.refresh(participant)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate participant record or constraint violation.",
        )

    return SurveySubmissionResponse(
        submission_id=str(participant.id),
        participant_id=participant.participant_code,
        status=participant.status,
        gds15_score=gds_score,
        gad7_score=gad_score,
        somatic_score=som_score,
    )
