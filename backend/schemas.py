from typing import Optional

from pydantic import BaseModel, Field


class MedicationOut(BaseModel):
    id: str
    name: str
    strength: Optional[str] = None
    morning: int = 0
    afternoon: int = 0
    night: int = 0
    as_needed: bool = False
    as_needed_reason: Optional[str] = None
    meal_timing: str = "UNKNOWN"
    duration_days: Optional[int] = None
    confidence: float = 0.0
    missing_fields: list[str] = Field(default_factory=list)
    lasa_warning: Optional[str] = None
    generic_composition: Optional[str] = None
    verified_in_indian_db: bool = False
    suggested_match: Optional[str] = None
    suggested_composition: Optional[str] = None
    suggestions: list[str] = Field(default_factory=list)


class ParseResponse(BaseModel):
    transcript: str
    patient_name: Optional[str] = None
    medications: list[MedicationOut] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    requires_doctor_confirmation: bool = False
    red_flag_symptom: Optional[str] = None
    red_flag_codes: list[str] = Field(default_factory=list)
    general_instructions: list[str] = Field(default_factory=list)
    overall_confidence: float = 0.0
    mode: str = "local_deterministic"
    language: Optional[str] = None
    corrections_applied: list[str] = Field(default_factory=list)


class ParseRequest(BaseModel):
    transcript: str
    language: str = "hi"


class ApproveMedication(BaseModel):
    name: str
    strength: Optional[str] = None
    morning: int = 0
    afternoon: int = 0
    night: int = 0
    as_needed: bool = False
    as_needed_reason: Optional[str] = None
    meal_timing: str = "UNKNOWN"
    duration_days: Optional[int] = None
    form: Optional[str] = "Tablet"
    quantity: int = 1


class ApproveRequest(BaseModel):
    patient_name: Optional[str] = None
    language: str = "hi"
    medications: list[ApproveMedication]
    red_flag_symptom: Optional[str] = None
    red_flag_codes: list[str] = Field(default_factory=list)
    general_instructions: list[str] = Field(default_factory=list)


class RenderCardRequest(ApproveRequest):
    rx_id: Optional[str] = None


class LocalizedMed(BaseModel):
    name: str
    strength: Optional[str] = None
    morning: int = 0
    afternoon: int = 0
    night: int = 0
    meal_timing: str = "UNKNOWN"
    meal_label: str = ""
    duration_days: Optional[int] = None
    duration_label: str = ""
    as_needed: bool = False
    as_needed_reason: Optional[str] = None
    instruction: str


class LocalizedCard(BaseModel):
    patient_name: Optional[str] = None
    language: str
    language_label: str
    intro: str
    medications: list[LocalizedMed]
    red_flag_text: Optional[str] = None
    lines: list[str]
    daily_medicines: list[str] = Field(default_factory=list)
    sos_medicines: list[str] = Field(default_factory=list)
    general_instructions: list[str] = Field(default_factory=list)
    sections: list[dict] = Field(default_factory=list)


class ApproveResponse(BaseModel):
    prescription_id: str
    rx_id: str
    language: str
    language_label: str
    approved: bool = True
    patient_script_local: str
    localized_card: LocalizedCard
    audio_url: Optional[str] = None
    mode: str = "local_deterministic"
