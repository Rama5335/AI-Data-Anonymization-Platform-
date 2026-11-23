"""Build SQLAlchemy URLs from validated connection request payloads."""

from sqlalchemy.engine import URL

from app.schemas.discovery import ConnectionDetails


def build_mssql_url(details: ConnectionDetails) -> URL:
    """Convert request-scoped connection details into a one-shot mssql+pyodbc URL.

    The returned URL is intentionally short-lived: callers should pass it
    straight to ``MssqlDiscoveryClient`` and let it be garbage-collected with
    the request. No URL is logged.
    """
    if details.auth_type == "sql":
        if not details.username or not details.password:
            raise ValueError("SQL authentication requires both username and password.")
        password = details.password.get_secret_value()
    else:
        password = None

    query: dict[str, str] = {
        "driver": details.driver,
        "Encrypt": "yes" if details.encrypt else "no",
        "TrustServerCertificate": ("yes" if details.trust_server_certificate else "no"),
        "Connection Timeout": str(details.timeout_seconds),
    }
    if details.auth_type == "windows":
        query["Trusted_Connection"] = "yes"

    # A Windows-authenticated default instance may be reachable through the
    # local SQL Server protocol rather than TCP 1433 (for example when TCP/IP
    # is disabled and SSMS uses shared memory).  Omitting the default port
    # preserves that behavior while still honoring explicitly configured ports.
    port = None if details.auth_type == "windows" and details.port == 1433 else details.port

    return URL.create(
        drivername="mssql+pyodbc",
        username=details.username,
        password=password,
        host=details.host,
        port=port,
        database=details.database,
        query=query,
    )
