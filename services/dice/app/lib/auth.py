"""Valida o JWT localmente com a chave pública do serviço Auth (RS256), como nos serviços Node."""
from dataclasses import dataclass
from functools import lru_cache

import jwt
from fastapi import Header

from app.config import config
from app.lib.errors import HttpError


@dataclass
class CurrentUser:
    id: str
    username: str
    token: str


@lru_cache
def _public_key() -> str:
    if config.jwt_public_key_file:
        with open(config.jwt_public_key_file, encoding="utf-8") as f:
            return f.read()
    return config.jwt_public_key or ""


def require_user(authorization: str | None = Header(default=None)) -> CurrentUser:
    if not authorization or not authorization.startswith("Bearer "):
        raise HttpError(401, "Sessão em falta. Inicia sessão outra vez.")
    token = authorization[7:]
    try:
        payload = jwt.decode(token, _public_key(), algorithms=["RS256"], issuer="alethea-auth")
    except jwt.PyJWTError:
        raise HttpError(401, "Sessão inválida ou expirada.")
    return CurrentUser(id=payload["sub"], username=payload.get("username", ""), token=token)
