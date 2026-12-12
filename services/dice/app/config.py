import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Config:
    service_name: str = "dice"
    port: int = int(os.getenv("PORT", "8000"))
    log_level: str = os.getenv("LOG_LEVEL", "INFO").upper()
    database_url: str = os.getenv("DATABASE_URL", "postgresql://alethea:alethea@localhost:5434/dice")
    rabbit_url: str | None = os.getenv("RABBITMQ_URL")
    jwt_public_key: str | None = os.getenv("JWT_PUBLIC_KEY")
    jwt_public_key_file: str | None = os.getenv("JWT_PUBLIC_KEY_FILE")
    characters_url: str = os.getenv("CHARACTERS_URL", "http://characters:3000")
    campaigns_url: str = os.getenv("CAMPAIGNS_URL", "http://campaigns:3000")
    # Origens que podem chamar a API a partir do browser (app web). "*" em dev, como os serviços Node.
    cors_origins: tuple[str, ...] = tuple(o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip())


config = Config()
