from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "FaceTrace"
    app_env: str = "development"
    debug: bool = True

    api_prefix: str = "/api"
    cors_origins: str = "http://localhost:5173"

    database_url: str = "sqlite:///./facetrace.db"

    secret_key: str = "dev-only-secret-key-change-me-0123456789abcdef"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7

    match_threshold: float = 0.5
    match_top_k: int = 10

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    smtp_use_tls: bool = True
    smtp_ssl: bool = False
    app_base_url: str = "http://localhost:5173"

    upload_dir: str = "uploads"
    max_upload_size_mb: int = 5
    found_data_retention_days: int = 90

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
