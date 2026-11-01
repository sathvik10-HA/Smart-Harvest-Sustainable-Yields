from fastapi import HTTPException, status, Request
from fastapi.responses import JSONResponse
from app.core.logging import logger


class APIException(HTTPException):
    def __init__(self, status_code: int, message: str, code: str = "ERROR", details: list = None):
        super().__init__(status_code=status_code, detail=message)
        self.message = message
        self.code = code
        self.details = details or []


class UnauthorizedException(APIException):
    def __init__(self, message: str = "Authentication failed or token invalid"):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message=message,
            code="UNAUTHORIZED"
        )


class ForbiddenException(APIException):
    def __init__(self, message: str = "Access forbidden for this user role"):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=message,
            code="FORBIDDEN"
        )


class NotFoundException(APIException):
    def __init__(self, message: str = "Requested resource not found"):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            message=message,
            code="NOT_FOUND"
        )


class BadRequestException(APIException):
    def __init__(self, message: str = "Invalid request payload or parameters"):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            message=message,
            code="BAD_REQUEST"
        )


async def custom_api_exception_handler(request: Request, exc: APIException):
    logger.warning(f"APIException [{exc.code}] on {request.url.path}: {exc.message}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": exc.message,
            "error": {
                "code": exc.code,
                "details": exc.details
            }
        }
    )


async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.url.path}: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "message": "An internal server error occurred.",
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "details": [str(exc)] if settings_debug_mode() else []
            }
        }
    )


def settings_debug_mode():
    from app.core.config import settings
    return settings.DEBUG
