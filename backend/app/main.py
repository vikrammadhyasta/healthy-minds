from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.auth import router as auth_router
from app.api.v1.researcher import router as researcher_router
from app.api.v1.submissions import router as submissions_router
from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
import app.models  # noqa: F401
from app.models.user import User

Base.metadata.create_all(bind=engine)


def seed_initial_researcher():
    db = SessionLocal()
    try:
        email = settings.seed_researcher_email.lower().strip()
        existing = db.query(User).filter(User.email == email).first()
        if not existing:
            db.add(
                User(
                    email=email,
                    password_hash=hash_password(settings.seed_researcher_password),
                    role="researcher",
                    is_active=True,
                )
            )
        else:
            existing.password_hash = hash_password(settings.seed_researcher_password)
            existing.role = "researcher"
            existing.is_active = True
        db.commit()
    finally:
        db.close()


seed_initial_researcher()

app = FastAPI(title="Healthy Minds API", version="0.2.0")

origins = [origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(submissions_router)
app.include_router(researcher_router)


@app.get("/health")
def health_check():
    return {"status": "ok"}
