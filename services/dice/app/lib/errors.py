from fastapi import Request
from fastapi.responses import JSONResponse


class HttpError(Exception):
    def __init__(self, status: int, message: str, details=None):
        self.status = status
        self.message = message
        self.details = details


async def http_error_handler(request: Request, exc: HttpError):
    return JSONResponse(status_code=exc.status, content={"message": exc.message, "details": exc.details})
