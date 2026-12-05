"""Logs em JSON para o stdout, com o mesmo formato dos serviços Node (pino)."""
import json
import logging
import sys
from datetime import datetime, timezone

from app.config import config


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        entry = {
            "time": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname.lower(),
            "service": config.service_name,
            "msg": record.getMessage(),
        }
        entry.update(getattr(record, "extra_fields", {}))
        if record.exc_info:
            entry["err"] = self.formatException(record.exc_info)
        return json.dumps(entry, ensure_ascii=False)


def setup_logging() -> logging.Logger:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(JsonFormatter())
    root = logging.getLogger()
    root.handlers = [handler]
    root.setLevel(config.log_level)
    return logging.getLogger("dice")


logger = logging.getLogger("dice")


def log(level: int, msg: str, **fields) -> None:
    logger.log(level, msg, extra={"extra_fields": fields})
