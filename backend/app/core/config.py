from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

INSECURE_DEFAULTS = {
    "dev-secret-change-in-production",
    "replace-with-a-long-random-secret-key-for-local-dev",
    "replace-with-a-64-char-random-secret-key",
    "ChangeMe123!",
}


class Settings(BaseSettings):
    environment: Literal["development", "staging", "production"] = "development"
    database_url: str
    cors_origins: str = "http://localhost:8081"
    jwt_secret_key: str = "dev-secret-change-in-production"
    jwt_expire_minutes: int = 480
    seed_researcher_email: str = "researcher@healthyminds.org"
    seed_researcher_password: str = "ChangeMe123!"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @model_validator(mode="after")
    def validate_production_security(self) -> "Settings":
        if self.environment == "production":
            if self.jwt_secret_key in INSECURE_DEFAULTS or len(self.jwt_secret_key) < 32:
                raise ValueError("JWT_SECRET_KEY must be a unique random string of at least 32 characters in production.")
            if self.seed_researcher_password in INSECURE_DEFAULTS or len(self.seed_researcher_password) < 12:
                raise ValueError("SEED_RESEARCHER_PASSWORD must be changed from default and >= 12 chars in production.")
            if "*" in self.cors_origins:
                raise ValueError("Wildcard '*' CORS_ORIGINS is forbidden in production.")
        return self


settings = Settings()
