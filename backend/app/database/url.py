"""Build SQLAlchemy URLs from validated connection request payloads."""

import logging

from sqlalchemy.engine import URL

from app.schemas.discovery import ConnectionDetails

logger = logging.getLogger(__name__)


def odbc_value(value: str) -> str:
    """Quote an ODBC connection-string value when it needs quoting.

    Without this, a username such as ``sa;SERVER=other`` would add or
    override connection attributes. A quoted value is wrapped in braces
    and any closing brace inside it is doubled.
    """
    if ";" in value or "}" in value or value.startswith("{") or value != value.strip():
        return "{" + value.replace("}", "}}") + "}"
    return value


def build_odbc_string(details: ConnectionDetails, *, database: str | None = None) -> str:
    """Build the ODBC connection string used for every target connection.

    The login timeout is deliberately not part of the string: ODBC
    Driver 18 has no such keyword and answers "Invalid connection string
    attribute". Callers pass it through ``pyodbc.connect(timeout=...)``.

    Raises ``ValueError`` when SQL authentication lacks credentials.
    """
    parts = [f"DRIVER={{{details.driver}}}"]

    # A Windows-authenticated default instance may be reachable through the
    # local SQL Server protocol rather than TCP 1433 (for example when TCP/IP
    # is disabled and SSMS uses shared memory).  Omitting the default port
    # preserves that behavior while still honoring explicitly configured ports.
    if details.auth_type == "windows" and details.port == 1433:
        parts.append(f"SERVER={details.host}")
    else:
        parts.append(f"SERVER={details.host},{details.port}")

    target = database or details.database
    if target:
        parts.append(f"DATABASE={odbc_value(target)}")

    if details.auth_type == "windows":
        parts.append("Trusted_Connection=yes")
    else:
        password = details.password.get_secret_value() if details.password else ""
        if not details.username or not password:
            raise ValueError("SQL authentication requires both username and password.")
        parts.append(f"UID={odbc_value(details.username)}")
        parts.append(f"PWD={odbc_value(password)}")

    parts.append(f"Encrypt={'yes' if details.encrypt else 'no'}")
    parts.append(f"TrustServerCertificate={'yes' if details.trust_server_certificate else 'no'}")
    return ";".join(parts)


def build_mssql_url(details: ConnectionDetails) -> URL:
    """Convert request-scoped connection details into a one-shot mssql+pyodbc URL.

    The returned URL is intentionally short-lived: callers should pass it
    straight to ``MssqlDiscoveryClient`` and let it be garbage-collected with
    the request. The connection string is never logged.
    """
    odbc_connect = build_odbc_string(details)
    logger.info(
        f"Building MSSQL URL: driver={details.driver}, "
        f"host={details.host}, port={details.port}, "
        f"auth_type={details.auth_type}"
    )
    return URL.create(
        drivername="mssql+pyodbc",
        query={"odbc_connect": odbc_connect},
    )
