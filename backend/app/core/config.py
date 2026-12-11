from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    cors_origins: str = "http://localhost:5173"
    jwt_secret_key: str = "dev-secret-change-in-production"
    jwt_expire_minutes: int = 480
    seed_researcher_email: str = "researcher@healthyminds.org"
    seed_researcher_password: str = "ChangeMe123!"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
