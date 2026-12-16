from contextlib import asynccontextmanager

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


def seed_initial_researcher() -> None:
    """Create initial researcher account only if no users exist yet (never overwrite existing accounts)."""
    db = SessionLocal()
    try:
        has_any_user = db.query(User.id).first() is not None
        if has_any_user:
            return
        email = settings.seed_researcher_email.lower().strip()
        db.add(
            User(
                email=email,
                password_hash=hash_password(settings.seed_researcher_password),
                role="researcher",
                is_active=True,
            )
        )
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_initial_researcher()
    yield


is_prod = settings.environment == "production"
app = FastAPI(
    title="Healthy Minds API",
    version="0.2.0",
    lifespan=lifespan,
    docs_url=None if is_prod else "/docs",
    redoc_url=None if is_prod else "/redoc",
    openapi_url=None if is_prod else "/openapi.json",
)

origins = [origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth_router)
app.include_router(submissions_router)
app.include_router(researcher_router)


@app.get("/health")
def health_check():
    return {"status": "ok", "environment": settings.environment}
