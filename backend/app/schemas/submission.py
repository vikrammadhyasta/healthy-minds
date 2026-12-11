from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
    )


class ParticipantInfoInput(CamelModel):
    participant_id: str = Field(..., min_length=3, max_length=32)
    study_area: Literal["Alevoor", "Kadekar", "Kaup"]
    age: int | str
    gender: Literal["Male", "Female"]
    marital_status: Literal["Married", "Widowed", "Divorced or Separated", "Single"]
    education: Literal[
        "No schooling",
        "Primary school",
        "High school",
        "Higher secondary",
        "Diploma",
        "Graduate",
        "Postgraduate or above",
    ]
    religion: Literal["Hindu", "Muslim", "Christian", "Other"]
    employment: Literal["Employed", "Self-employed", "Homemaker", "Retired", "Unemployed"]
    monthly_household_income: int | float | str
    family_type: Literal["Nuclear family", "Joint or extended family"]
    living_arrangement: Literal["With family", "Away from family"]
    health_insurance: Literal["Yes", "No"]
    medical_condition: Literal["Yes", "No"]

    @field_validator("participant_id")
    @classmethod
    def clean_code(cls, v: str) -> str:
        cleaned = v.strip().upper()
        if not cleaned:
            raise ValueError("Participant ID cannot be empty")
        return cleaned

    @field_validator("age")
    @classmethod
    def validate_age(cls, v: int | str) -> int:
        age_int = int(str(v).strip())
        if age_int < 50 or age_int > 120:
            raise ValueError("Age must be between 50 and 120")
        return age_int

    @field_validator("monthly_household_income")
    @classmethod
    def validate_income(cls, v: int | float | str) -> int:
        income_int = int(float(str(v).strip()))
        if income_int < 0:
            raise ValueError("Monthly household income cannot be negative")
        return income_int


class MentalHealthInput(CamelModel):
    gds15: list[Literal["Yes", "No"]] = Field(..., min_length=15, max_length=15)
    gad7: list[int] = Field(..., min_length=7, max_length=7)
    somatic: list[int] = Field(..., min_length=8, max_length=8)

    @field_validator("gad7")
    @classmethod
    def validate_gad7(cls, v: list[int]) -> list[int]:
        if any(x < 0 or x > 3 for x in v):
            raise ValueError("GAD-7 values must be between 0 and 3")
        return v

    @field_validator("somatic")
    @classmethod
    def validate_somatic(cls, v: list[int]) -> list[int]:
        if any(x < 0 or x > 4 for x in v):
            raise ValueError("Somatic values must be between 0 and 4")
        return v


class DigitalLiteracyAnswerItem(CamelModel):
    selected: list[str]
    other: str = ""


class DigitalLiteracyInput(CamelModel):
    answers: list[DigitalLiteracyAnswerItem] = Field(..., min_length=13, max_length=13)


class AppFeedbackInput(CamelModel):
    answers: list[int] = Field(..., min_length=12, max_length=12)

    @field_validator("answers")
    @classmethod
    def validate_feedback(cls, v: list[int]) -> list[int]:
        if any(x < 1 or x > 5 for x in v):
            raise ValueError("App feedback values must be between 1 and 5")
        return v


class SurveySubmissionCreate(CamelModel):
    consent_accepted: bool = True
    language: str = "en"
    participant_info: ParticipantInfoInput
    mental_health: MentalHealthInput
    digital_literacy: DigitalLiteracyInput
    app_feedback: AppFeedbackInput


class SurveySubmissionResponse(CamelModel):
    submission_id: str
    participant_id: str
    status: str
    gds15_score: int
    gad7_score: int
    somatic_score: int
