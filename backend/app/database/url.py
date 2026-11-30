"""Build SQLAlchemy URLs from validated connection request payloads."""

import logging

from sqlalchemy.engine import URL

from app.schemas.discovery import ConnectionDetails

logger = logging.getLogger(__name__)


def build_mssql_url(details: ConnectionDetails) -> URL:
    """Convert request-scoped connection details into a one-shot mssql+pyodbc URL.

    The returned URL is intentionally short-lived: callers should pass it
    straight to ``MssqlDiscoveryClient`` and let it be garbage-collected with
    the request. No URL is logged.
    
    For pyodbc, we build an ODBC connection string and pass it via the
    'odbc_connect' query parameter, which SQLAlchemy will use directly.
    This avoids URL encoding issues with the DRIVER parameter.
    """
    if details.auth_type == "sql":
        if not details.username or not details.password:
            raise ValueError("SQL authentication requires both username and password.")
        password = details.password.get_secret_value()
        username = details.username
    else:
        password = None
        username = None

    # Build the ODBC connection string directly
    # Format: DRIVER={...};SERVER=host,port;DATABASE=db;UID=user;PWD=pass;...
    parts = [
        f"DRIVER={{{details.driver}}}",
    ]
    
    # A Windows-authenticated default instance may be reachable through the
    # local SQL Server protocol rather than TCP 1433 (for example when TCP/IP
    # is disabled and SSMS uses shared memory).  Omitting the default port
    # preserves that behavior while still honoring explicitly configured ports.
    if details.auth_type == "windows" and details.port == 1433:
        # For Windows auth with default port, use SERVER without port
        # to allow local named pipe connections
        parts.append(f"SERVER={details.host}")
    else:
        # For all other cases, explicitly specify the port
        parts.append(f"SERVER={details.host},{details.port}")
    
    if details.database:
        parts.append(f"DATABASE={details.database}")
    
    if details.auth_type == "windows":
        # Windows Authentication - use Trusted_Connection
        parts.append("Trusted_Connection=yes")
    else:
        # SQL Authentication - add username and password
        if username:
            parts.append(f"UID={username}")
        
        if password:
            # ODBC connection string escaping rules (official spec):
            # 1. If value contains semicolon OR closing brace, wrap in braces { }
            # 2. Inside a quoted value, closing braces } must be doubled: } -> }}
            # 3. Opening braces { can remain as-is inside quoted values
            # Reference: https://github.com/mkleehammer/pyodbc/wiki/Connecting-to-databases
            
            # Check if wrapping is needed (semicolon or closing brace present)
            needs_quoting = ";" in password or "}" in password
            
            if needs_quoting:
                # Escape closing braces by doubling them
                escaped_pwd = password.replace("}", "}}")
                # Wrap the escaped value in braces
                parts.append(f"PWD={{{escaped_pwd}}}")
            else:
                # No special characters, use bare value
                parts.append(f"PWD={password}")
    
    parts.append(f"Encrypt={'yes' if details.encrypt else 'no'}")
    parts.append(f"TrustServerCertificate={'yes' if details.trust_server_certificate else 'no'}")
    parts.append(f"Connection Timeout={details.timeout_seconds}")
    
    odbc_connect = ";".join(parts)
    
    # Safe diagnostic logging (no credentials)
    logger.info(
        f"Building MSSQL URL: driver={details.driver}, "
        f"host={details.host}, port={details.port}, "
        f"auth_type={details.auth_type}, "
        f"has_password={password is not None}, "
        f"odbc_connect_length={len(odbc_connect)}"
    )
    
    # Use the odbc_connect query parameter to pass the pre-built connection string
    return URL.create(
        drivername="mssql+pyodbc",
        query={"odbc_connect": odbc_connect},
    )
