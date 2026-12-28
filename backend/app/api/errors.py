"""Safe, coded API errors.

Clients receive a short human-readable ``detail`` plus a stable ``code``
the UI translates. Raw driver text is written to the server log only
(redacted) and is never part of an HTTP response.
"""

from __future__ import annotations

import logging
import re

from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse

from app.security.redaction import redact_text

logger = logging.getLogger(__name__)


class ApiError(HTTPException):
    """An ``HTTPException`` whose body also carries a machine-readable code."""

    def __init__(self, status_code: int, code: str, detail: str) -> None:
        super().__init__(status_code=status_code, detail=detail)
        self.code = code


async def api_error_handler(_request: Request, exc: ApiError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "code": exc.code},
        headers=exc.headers,
    )


# First match wins. "Cannot open database" (4060) comes before the login
# failure (18456) because SQL Server reports both when the login is valid
# but the requested database is missing or not accessible.
#
# Bad SQL Server credentials are a 400, not a 401: a 401 means the
# *application* session is invalid and would sign the user out.
_DRIVER_ERRORS: tuple[tuple[re.Pattern[str], int, str, str], ...] = (
    (
        re.compile(r"\(4060\)|Cannot open database", re.IGNORECASE),
        400,
        "sql_database_unavailable",
        "The database does not exist or this login cannot access it.",
    ),
    (
        re.compile(r"\(18456\)|\b28000\b"),
        400,
        "sql_login_failed",
        "SQL Server rejected the username or password.",
    ),
    (
        re.compile(r"\bIM00[23]\b|Can't open lib", re.IGNORECASE),
        503,
        "sql_driver_missing",
        "The SQL Server ODBC driver is not installed on the application server.",
    ),
    (
        re.compile(r"SSL Provider|certificate verify failed", re.IGNORECASE),
        503,
        "sql_tls_failed",
        "A secure connection to SQL Server could not be established.",
    ),
    (
        re.compile(r"\(3201\)|Cannot open backup device", re.IGNORECASE),
        503,
        "backup_path_unavailable",
        "SQL Server cannot access the backup folder. Check BACKUP_SERVER_DIR and its permissions.",
    ),
    (
        re.compile(r"\((?:229|262|916)\)|permission (?:was )?denied", re.IGNORECASE),
        400,
        "sql_permission_denied",
        "This SQL Server login does not have the required permission.",
    ),
    (
        re.compile(r"\b(?:HYT00|HYT01|08001|08S01)\b|timeout expired", re.IGNORECASE),
        503,
        "sql_unreachable",
        "SQL Server could not be reached. Check the host, port and network.",
    ),
)


def driver_error(
    exc: BaseException,
    *,
    fallback_code: str = "sql_error",
    fallback_detail: str = "The SQL Server operation failed.",
) -> ApiError:
    """Translate a database/driver exception into a safe ``ApiError``."""
    text = str(exc)
    logger.error("%s: %s: %s", fallback_code, type(exc).__name__, redact_text(text))
    for pattern, status_code, code, detail in _DRIVER_ERRORS:
        if pattern.search(text):
            return ApiError(status_code, code, detail)
    return ApiError(503, fallback_code, fallback_detail)


def invalid_connection(exc: ValueError) -> ApiError:
    """422 for connection details rejected before contacting the server."""
    return ApiError(422, "connection_invalid", str(exc))
