from cryptography.fernet import Fernet

from app.security.credentials import CredentialCipher
from app.security.passwords import hash_password, verify_password
from app.security.redaction import redact_text, sanitize_details
from app.security.tokens import create_access_token, verify_access_token


def test_credential_cipher_round_trip() -> None:
    cipher = CredentialCipher(Fernet.generate_key().decode("utf-8"))
    assert (
        cipher.decrypt(cipher.encrypt("Server=local;Password=secret"))
        == "Server=local;Password=secret"
    )


def test_password_and_token_primitives() -> None:
    hashed = hash_password("correct horse battery staple")
    assert verify_password("correct horse battery staple", hashed)
    secret = "test-secret-with-at-least-thirty-two-bytes"
    token = create_access_token("user-id", secret, 5)
    assert verify_access_token(token, secret) == "user-id"


def test_redact_text_removes_passwords_from_connection_strings() -> None:
    """Ensure ODBC/ADO connection string passwords are redacted."""
    text = "Connection failed: Server=127.0.0.1;UID=sa;PWD=SuperSecret123;Database=test"
    result = redact_text(text)
    assert "SuperSecret123" not in result
    assert "[REDACTED]" in result
    assert "Server=127.0.0.1" in result  # non-secret parts remain


def test_redact_text_removes_bearer_tokens() -> None:
    """Ensure Bearer tokens are redacted from error messages."""
    text = "Authorization failed: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
    result = redact_text(text)
    assert "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9" not in result
    assert "[REDACTED]" in result


def test_redact_text_removes_api_keys() -> None:
    """Ensure OpenAI-style API keys are redacted."""
    text = "API call failed with key: sk-proj-abcdef1234567890ABCDEF"
    result = redact_text(text)
    assert "sk-proj-abcdef1234567890ABCDEF" not in result
    assert "[REDACTED]" in result


def test_redact_text_truncates_long_messages() -> None:
    """Ensure very long error messages are truncated."""
    text = "x" * 1000
    result = redact_text(text, max_len=100)
    assert len(result) <= 100
    assert result.endswith("...")


def test_sanitize_details_redacts_password_keys() -> None:
    """Ensure keys containing 'password' are redacted in audit details."""
    details = {
        "username": "alice",
        "password": "SuperSecret123",
        "db_password": "AnotherSecret",
        "connection_string": "Server=x;PWD=SecretPwd",
    }
    result = sanitize_details(details)
    assert result["username"] == "alice"
    assert result["password"] == "[REDACTED]"
    assert result["db_password"] == "[REDACTED]"
    # connection_string value should be redacted too (PWD=...)
    assert "SecretPwd" not in result["connection_string"]


def test_sanitize_details_redacts_nested_secrets() -> None:
    """Ensure nested dicts are sanitized recursively."""
    details = {
        "connection": {
            "host": "127.0.0.1",
            "password": "NestedSecret",
        },
        "table_name": "Users",
    }
    result = sanitize_details(details)
    assert result["connection"]["host"] == "127.0.0.1"
    assert result["connection"]["password"] == "[REDACTED]"
    assert result["table_name"] == "Users"


def test_sanitize_details_preserves_non_secret_data() -> None:
    """Ensure non-secret operational data is kept intact."""
    details = {
        "table_name": "Users",
        "column_name": "email",
        "row_count": 1000,
        "success": True,
    }
    result = sanitize_details(details)
    assert result == details  # unchanged
