from __future__ import annotations

import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.entities import Company, JobDescription, Resume, ResumeSkill, User
from app.resume.extractor import analyze_resume_text, compare_resume_with_jd, extract_text_from_file
from app.schemas.resume import CompanyOut, JobDescriptionCreate, JobDescriptionOut, ResumeOut
from app.services.vector_rag import index_document_for_rag

router = APIRouter(tags=["Resumes & Job Intelligence"])

ALLOWED_EXTENSIONS = {"pdf", "docx"}


@router.post("/resumes/upload", response_model=ResumeOut, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename or "." not in file.filename:
        raise HTTPException(status_code=400, detail="Valid PDF or DOCX file required.")

    ext = file.filename.rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX resumes are supported.")

    settings = get_settings()
    content = await file.read()
    max_bytes = settings.MAX_RESUME_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum size of {settings.MAX_RESUME_SIZE_MB} MB.",
        )

    upload_dir = Path(settings.UPLOAD_DIR) / current_user.id
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4()}.{ext}"
    dest = upload_dir / safe_name
    dest.write_bytes(content)

    try:
        raw_text = extract_text_from_file(dest, ext)
    except Exception as exc:
        dest.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=f"Failed to parse document: {exc}") from exc

    parsed_data, completeness = analyze_resume_text(raw_text, fallback_name=current_user.full_name)

    # Mark previous resumes inactive so latest is active
    db.query(Resume).filter(Resume.user_id == current_user.id).update({"is_active": False})

    resume = Resume(
        user_id=current_user.id,
        filename=file.filename,
        file_path=str(dest),
        file_type=ext,
        raw_text=raw_text,
        parsed_data=parsed_data,
        completeness_score=completeness,
        is_active=True,
    )
    db.add(resume)
    db.flush()

    for skill in parsed_data.get("skills", []):
        db.add(ResumeSkill(resume_id=resume.id, skill_name=skill, category="technical"))

    db.commit()
    db.refresh(resume)
    await index_document_for_rag(current_user.id, resume.id, "resume", raw_text)
    return resume


@router.get("/resumes", response_model=list[ResumeOut])
def list_resumes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.created_at.desc())
        .all()
    )


@router.delete("/resumes/{resume_id}")
def delete_resume(
    resume_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found.")
    Path(resume.file_path).unlink(missing_ok=True)
    db.delete(resume)
    db.commit()
    return {"message": "Resume deleted."}


@router.post("/job-descriptions", response_model=JobDescriptionOut, status_code=status.HTTP_201_CREATED)
def analyze_job_description(
    payload: JobDescriptionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    active_resume = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id, Resume.is_active.is_(True))
        .first()
    )
    resume_skills = active_resume.parsed_data.get("skills", []) if active_resume else []
    dossier_skills = (
        current_user.dossier.skills
        if current_user.dossier and current_user.dossier.skills
        else []
    )
    combined_skills = list(dict.fromkeys(list(resume_skills) + list(dossier_skills)))
    comparison = compare_resume_with_jd(combined_skills, payload.raw_text)

    company = None
    if payload.company_name:
        company = db.query(Company).filter(Company.name.ilike(payload.company_name.strip())).first()

    jd = JobDescription(
        user_id=current_user.id,
        company_id=company.id if company else None,
        title=payload.title.strip(),
        company_name=payload.company_name.strip() if payload.company_name else None,
        raw_text=payload.raw_text,
        extracted_data=comparison,
        match_score=comparison["match_score"],
        missing_skills=comparison["missing_skills"],
    )
    db.add(jd)
    db.commit()
    db.refresh(jd)
    return jd


@router.get("/job-descriptions", response_model=list[JobDescriptionOut])
def list_job_descriptions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(JobDescription)
        .filter(JobDescription.user_id == current_user.id)
        .order_by(JobDescription.created_at.desc())
        .all()
    )


@router.get("/companies", response_model=list[CompanyOut])
def list_companies(db: Session = Depends(get_db)):
    return db.query(Company).order_by(Company.name.asc()).all()
