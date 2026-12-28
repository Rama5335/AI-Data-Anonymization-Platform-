"""Test real connection to SQL Server with actual credentials."""

import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from pydantic import SecretStr

from app.database.mssql import MssqlDiscoveryClient
from app.database.url import build_mssql_url
from app.schemas.discovery import ConnectionDetails


def test_real_connection():
    """Test connection with real credentials from Docker container."""
    print("=" * 60)
    print("Testing Real SQL Server Connection")
    print("=" * 60)

    # Real credentials from Docker container
    details = ConnectionDetails(
        host="127.0.0.1",
        port=1434,
        auth_type="sql",
        username="sa",
        password=SecretStr("Aa1!04438c70654d40c58a7bfb154135fffa!"),
        database=None,  # Connect to master first
        driver="ODBC Driver 18 for SQL Server",
        encrypt=True,
        trust_server_certificate=True,
        timeout_seconds=5,
    )

    print("\n1. Connection Details:")
    print(f"   Host: {details.host}")
    print(f"   Port: {details.port}")
    print(f"   Auth: {details.auth_type}")
    print(f"   User: {details.username}")
    print(f"   Driver: {details.driver}")

    print("\n2. Building URL...")
    try:
        url = build_mssql_url(details)
        print("   ✓ URL built successfully")
        print(f"   URL type: {type(url).__name__}")
    except Exception as e:
        print(f"   ✗ URL build failed: {e}")
        return False

    print("\n3. Creating MssqlDiscoveryClient...")
    try:
        client = MssqlDiscoveryClient(url, details.timeout_seconds)
        print("   ✓ Client created successfully")
    except Exception as e:
        print(f"   ✗ Client creation failed: {e}")
        return False

    print("\n4. Testing connection...")
    try:
        client.test_connection()
        print("   ✓ Connection test PASSED")
    except Exception as e:
        print(f"   ✗ Connection test FAILED: {e}")
        client.dispose()
        return False

    print("\n5. Listing databases...")
    try:
        databases = client.list_databases()
        print(f"   ✓ Found {len(databases)} databases:")
        for db in databases:
            print(f"      - {db}")
    except Exception as e:
        print(f"   ✗ List databases failed: {e}")
        client.dispose()
        return False

    print("\n6. Disposing client...")
    client.dispose()
    print("   ✓ Client disposed")

    print("\n" + "=" * 60)
    print("✓ ALL TESTS PASSED - Connection Working!")
    print("=" * 60)
    return True


if __name__ == "__main__":
    success = test_real_connection()
    sys.exit(0 if success else 1)
