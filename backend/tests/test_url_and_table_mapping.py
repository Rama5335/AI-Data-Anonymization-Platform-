"""Unit tests for the URL builder and the TABLE->BASE TABLE mapping fix."""

from unittest.mock import MagicMock, patch

from app.database.url import build_mssql_url
from app.schemas.discovery import ConnectionDetails


def test_build_mssql_url_uses_odbc_connect_string() -> None:
    """Test that build_mssql_url creates a proper ODBC connection string.
    
    The URL should use the odbc_connect parameter with a fully-formed
    ODBC connection string to avoid driver name encoding issues.
    """
    details = ConnectionDetails(
        host="mssql.local",
        port=1433,
        auth_type="sql",
        username="sa",
        password="P@ssw0rd!",
        database="appdb",
        driver="ODBC Driver 18 for SQL Server",
        encrypt=True,
        trust_server_certificate=True,
        timeout_seconds=7,
    )
    url = build_mssql_url(details)
    assert url.drivername == "mssql+pyodbc"
    
    # The connection details should be in the odbc_connect parameter
    assert "odbc_connect" in url.query
    odbc_str = url.query["odbc_connect"]
    
    # Verify key components are present
    assert "DRIVER={ODBC Driver 18 for SQL Server}" in odbc_str
    assert "SERVER=mssql.local,1433" in odbc_str
    assert "DATABASE=appdb" in odbc_str
    assert "UID=sa" in odbc_str
    assert "PWD=P@ssw0rd!" in odbc_str
    assert "Encrypt=yes" in odbc_str
    assert "TrustServerCertificate=yes" in odbc_str
    assert "Connection Timeout=7" in odbc_str


def test_build_mssql_url_escapes_special_chars_in_password() -> None:
    """Test that curly braces in passwords are properly escaped.
    
    According to ODBC spec:
    - Opening braces { do NOT need escaping inside quoted values
    - Closing braces } MUST be doubled: } -> }}
    - Value must be wrapped in braces if it contains ; or }
    """
    details = ConnectionDetails(
        host="localhost",
        port=1433,
        auth_type="sql",
        username="sa",
        password="P@ss{w0}rd!",
        database="test",
        driver="ODBC Driver 18 for SQL Server",
    )
    url = build_mssql_url(details)
    odbc_str = url.query["odbc_connect"]
    
    # Closing brace should be doubled, value wrapped due to }
    # Opening brace remains as-is per ODBC spec
    assert "PWD={P@ss{w0}}rd!}" in odbc_str


def test_build_mssql_url_escapes_semicolon_in_password() -> None:
    """Test that passwords with semicolons are wrapped in braces."""
    details = ConnectionDetails(
        host="localhost",
        port=1433,
        auth_type="sql",
        username="sa",
        password="Pass;word",
        database="test",
        driver="ODBC Driver 18 for SQL Server",
    )
    url = build_mssql_url(details)
    odbc_str = url.query["odbc_connect"]
    
    # Password with semicolon should be wrapped in braces
    assert "PWD={Pass;word}" in odbc_str


def test_build_mssql_url_escapes_opening_brace_in_password() -> None:
    """Test password with opening brace only.
    
    Per ODBC spec, opening braces do not need escaping inside quoted values.
    However, if the password has no ; or }, it doesn't need quoting.
    """
    details = ConnectionDetails(
        host="localhost",
        port=1433,
        auth_type="sql",
        username="sa",
        password="Pass{word",
        database="test",
        driver="ODBC Driver 18 for SQL Server",
    )
    url = build_mssql_url(details)
    odbc_str = url.query["odbc_connect"]
    
    # Opening brace alone doesn't require quoting
    assert "PWD=Pass{word" in odbc_str


def test_build_mssql_url_escapes_closing_brace_in_password() -> None:
    """Test password with closing brace only.
    
    Per ODBC spec, closing braces must be doubled and value must be quoted.
    """
    details = ConnectionDetails(
        host="localhost",
        port=1433,
        auth_type="sql",
        username="sa",
        password="Pass}word",
        database="test",
        driver="ODBC Driver 18 for SQL Server",
    )
    url = build_mssql_url(details)
    odbc_str = url.query["odbc_connect"]
    
    # Closing brace should be doubled and value wrapped
    assert "PWD={Pass}}word}" in odbc_str


def test_build_mssql_url_escapes_braces_and_semicolon_together() -> None:
    """Test password with both braces and semicolons.
    
    Per ODBC spec:
    - Closing braces must be doubled: } -> }}
    - Opening braces remain as-is inside quoted values
    - Value must be wrapped due to ; or }
    """
    details = ConnectionDetails(
        host="localhost",
        port=1433,
        auth_type="sql",
        username="sa",
        password="Pass{w0};rd",  # Has {, }, and ;
        database="test",
        driver="ODBC Driver 18 for SQL Server",
    )
    url = build_mssql_url(details)
    odbc_str = url.query["odbc_connect"]
    
    # Opening brace as-is, closing brace doubled, wrapped due to ; and }
    # Input: Pass{w0};rd
    # After escaping }: Pass{w0}};rd
    # After wrapping: {Pass{w0}};rd}
    assert "PWD={Pass{w0}};rd}" in odbc_str


def test_build_mssql_url_escapes_password_with_braces_and_semicolon() -> None:
    """Test password that starts with brace and contains semicolon.
    
    Per ODBC spec:
    - Closing braces doubled: } -> }}
    - Opening braces as-is
    - Wrapped in outer braces
    """
    details = ConnectionDetails(
        host="localhost",
        port=1433,
        auth_type="sql",
        username="sa",
        password="{Pass;word}",
        database="test",
        driver="ODBC Driver 18 for SQL Server",
    )
    url = build_mssql_url(details)
    odbc_str = url.query["odbc_connect"]
    
    # Opening brace as-is, closing brace doubled, wrapped
    # Input: {Pass;word}
    # After escaping }: {Pass;word}}
    # After wrapping: {{Pass;word}}}
    # Result: PWD={{Pass;word}}}
    assert "PWD={{Pass;word}}}" in odbc_str


def test_build_mssql_url_handles_no_database() -> None:
    """Test that the connection string works without specifying a database."""
    details = ConnectionDetails(
        host="localhost",
        port=1434,
        auth_type="sql",
        username="sa",
        password="TestPass123!",
        driver="ODBC Driver 18 for SQL Server",
    )
    url = build_mssql_url(details)
    odbc_str = url.query["odbc_connect"]
    
    assert "DRIVER={ODBC Driver 18 for SQL Server}" in odbc_str
    assert "SERVER=localhost,1434" in odbc_str
    assert "UID=sa" in odbc_str
    # DATABASE should not be present
    assert "DATABASE=" not in odbc_str


def test_build_mssql_url_rejects_sql_without_password() -> None:
    details = ConnectionDetails(
        host="mssql.local",
        port=1433,
        auth_type="sql",
        username="sa",
        database="appdb",
    )
    import pytest

    with pytest.raises(ValueError, match="SQL authentication requires both username and password"):
        build_mssql_url(details)


def test_build_mssql_url_enables_windows_authentication() -> None:
    details = ConnectionDetails(
        host="localhost",
        port=1433,
        auth_type="windows",
        database="Anonymization_TestDB",
        driver="ODBC Driver 18 for SQL Server",
        trust_server_certificate=True,
    )
    url = build_mssql_url(details)
    assert url.port is None
    assert url.username is None
    assert url.password is None
    
    # With odbc_connect, Trusted_Connection is in the connection string
    assert "odbc_connect" in url.query
    odbc_str = url.query["odbc_connect"]
    assert "Trusted_Connection=yes" in odbc_str
    
    # For Windows auth with default port, SERVER should not include port
    # to allow local named pipe connections
    assert "SERVER=localhost" in odbc_str
    assert "SERVER=localhost,1433" not in odbc_str


def test_list_objects_translates_table_to_base_table() -> None:
    captured: dict[str, str] = {}

    def fake_execute(query: object, params: dict[str, str]) -> MagicMock:
        captured.update(params)
        result = MagicMock()
        result.mappings.return_value.all.return_value = []
        return result

    engine = MagicMock()
    engine.connect.return_value.__enter__.return_value.execute.side_effect = fake_execute
    with patch("app.database.mssql.create_engine", return_value=engine):
        from app.database.mssql import MssqlDiscoveryClient

        client = MssqlDiscoveryClient("mssql+pyodbc://example")
        client.list_objects("TABLE")
    assert captured == {"catalog_type": "BASE TABLE"}


def test_build_mssql_url_creates_sqlalchemy_compatible_url() -> None:
    """Regression test: ensure the URL can be used with SQLAlchemy without IM002 errors.
    
    This test verifies that the odbc_connect parameter is properly handled
    by SQLAlchemy's URL object and doesn't cause "Data source name not found"
    (IM002) errors.
    """
    from sqlalchemy import create_engine
    
    details = ConnectionDetails(
        host="localhost",
        port=1434,
        auth_type="sql",
        username="sa",
        password="TestPassword123!",
        database="master",
        driver="ODBC Driver 18 for SQL Server",
        encrypt=True,
        trust_server_certificate=True,
        timeout_seconds=5,
    )
    
    url = build_mssql_url(details)
    
    # Verify the URL can be converted to string (SQLAlchemy requirement)
    url_str = str(url)
    assert "mssql+pyodbc" in url_str
    assert "odbc_connect" in url_str
    
    # Verify SQLAlchemy can create an engine with this URL
    # (This doesn't actually connect, just validates the URL structure)
    engine = create_engine(url, pool_pre_ping=False)
    assert engine is not None
    engine.dispose()
