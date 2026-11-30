"""Quick diagnostic script for SQL Server connection issues.

This script helps diagnose connection problems by testing:
1. ODBC driver availability
2. Direct pyodbc connection
3. SQLAlchemy engine creation
4. Actual API endpoint behavior

Usage:
    python scripts/diagnose_connection.py

Note: Update the connection details below with your actual server configuration.
"""

import sys
from pathlib import Path

# Add backend to path
backend_dir = Path(__file__).parent.parent
sys.path.insert(0, str(backend_dir))

print("=" * 70)
print("SQL SERVER CONNECTION DIAGNOSTIC TOOL")
print("=" * 70)

# Configuration - UPDATE THESE VALUES
HOST = "127.0.0.1"
PORT = 1434
DATABASE = "master"
USERNAME = "sa"
PASSWORD = input("\nEnter SA password (will not be displayed): ")

print("\n" + "=" * 70)
print("STEP 1: Check ODBC Driver Installation")
print("=" * 70)

try:
    import pyodbc
    
    drivers = pyodbc.drivers()
    print(f"\nFound {len(drivers)} ODBC driver(s):")
    for driver in drivers:
        print(f"  {'✅' if 'SQL Server' in driver else '  '} {driver}")
    
    if "ODBC Driver 18 for SQL Server" in drivers:
        print("\n✅ Required driver 'ODBC Driver 18 for SQL Server' is installed")
    else:
        print("\n❌ Required driver 'ODBC Driver 18 for SQL Server' is NOT installed")
        print("   Install from: https://learn.microsoft.com/en-us/sql/connect/odbc/download-odbc-driver-for-sql-server")
        sys.exit(1)
except ImportError:
    print("❌ pyodbc module not found. Install with: pip install pyodbc")
    sys.exit(1)

print("\n" + "=" * 70)
print("STEP 2: Test Direct pyodbc Connection")
print("=" * 70)

conn_str = (
    f"DRIVER={{ODBC Driver 18 for SQL Server}};"
    f"SERVER={HOST},{PORT};"
    f"DATABASE={DATABASE};"
    f"UID={USERNAME};"
    f"PWD={PASSWORD};"
    f"Encrypt=yes;"
    f"TrustServerCertificate=yes;"
    f"Connection Timeout=5;"
)

print(f"\nAttempting connection to {HOST}:{PORT}/{DATABASE}...")

try:
    conn = pyodbc.connect(conn_str)
    cursor = conn.cursor()
    cursor.execute("SELECT @@VERSION")
    version = cursor.fetchone()[0]
    print(f"\n✅ Direct pyodbc connection SUCCESSFUL!")
    print(f"   SQL Server Version: {version.split()[0]} {version.split()[1]}")
    cursor.close()
    conn.close()
    pyodbc_success = True
except pyodbc.Error as e:
    error_code = e.args[0] if e.args else "Unknown"
    error_msg = e.args[1] if len(e.args) > 1 else str(e)
    print(f"\n❌ Connection failed!")
    print(f"   Error Code: {error_code}")
    
    if error_code == "IM002":
        print("   ❌ IM002 = Data source name not found (driver issue)")
        print("\n   Troubleshooting:")
        print("   1. Verify driver name matches exactly")
        print("   2. Check 32-bit vs 64-bit Python/driver mismatch")
        print("   3. Reinstall ODBC Driver 18")
    elif error_code == "28000":
        print("   ⚠️  28000 = Login failed (authentication issue)")
        print("   BUT: Connection reached SQL Server! Driver is working. ✅")
        print("\n   Check:")
        print("   1. Username and password are correct")
        print("   2. SQL Server authentication is enabled")
        print("   3. User has appropriate permissions")
        pyodbc_success = True  # Driver works, just auth failed
    elif "timeout" in error_msg.lower():
        print("   ⚠️  Connection timeout - SQL Server may not be reachable")
        print("\n   Check:")
        print("   1. SQL Server container is running: docker ps | grep mssql")
        print("   2. Port 1434 is exposed and accessible")
        print("   3. Firewall allows connection to port 1434")
    else:
        print(f"   Full error: {error_msg}")
    
    pyodbc_success = error_code == "28000"

if not pyodbc_success:
    print("\n⚠️  Cannot proceed to API tests - pyodbc connection failed")
    sys.exit(1)

print("\n" + "=" * 70)
print("STEP 3: Test SQLAlchemy URL Building")
print("=" * 70)

try:
    from app.database.url import build_mssql_url
    from app.schemas.discovery import ConnectionDetails
    
    details = ConnectionDetails(
        host=HOST,
        port=PORT,
        auth_type="sql",
        username=USERNAME,
        password=PASSWORD,
        database=DATABASE,
        driver="ODBC Driver 18 for SQL Server",
        encrypt=True,
        trust_server_certificate=True,
        timeout_seconds=5,
    )
    
    url = build_mssql_url(details)
    print(f"\n✅ URL built successfully")
    print(f"   Driver name: {url.drivername}")
    print(f"   Has odbc_connect: {'odbc_connect' in url.query}")
    
    # Test engine creation
    from sqlalchemy import create_engine, text
    
    engine = create_engine(url)
    print(f"\n✅ SQLAlchemy engine created successfully")
    
    # Try actual connection
    with engine.connect() as conn:
        result = conn.execute(text("SELECT @@VERSION"))
        version = result.scalar()
        print(f"\n✅ SQLAlchemy connection SUCCESSFUL!")
        print(f"   SQL Server: {version.split()[0]} {version.split()[1]}")
    
    engine.dispose()
    
except Exception as e:
    print(f"\n❌ SQLAlchemy test failed: {type(e).__name__}")
    error_msg = str(e)
    
    if "IM002" in error_msg:
        print("   ❌ IM002 error in SQLAlchemy layer")
        print("   This should not happen if direct pyodbc works!")
    elif "28000" in error_msg or "login" in error_msg.lower():
        print("   ⚠️  Authentication failed (but connection works ✅)")
    else:
        print(f"   Error: {error_msg}")

print("\n" + "=" * 70)
print("STEP 4: Test API Endpoint")
print("=" * 70)

try:
    from fastapi.testclient import TestClient
    from app.main import app
    from app.models.entities import User
    from app.security.deps import get_current_user
    
    # Mock authentication
    def mock_get_current_user():
        return User(id=1, username="testuser", role="user")
    
    app.dependency_overrides[get_current_user] = mock_get_current_user
    
    client = TestClient(app)
    
    payload = {
        "host": HOST,
        "port": PORT,
        "auth_type": "sql",
        "username": USERNAME,
        "password": PASSWORD,
        "database": DATABASE,
        "driver": "ODBC Driver 18 for SQL Server",
        "encrypt": True,
        "trust_server_certificate": True,
        "timeout_seconds": 5,
    }
    
    print(f"\nTesting POST /discovery/test-connection...")
    response = client.post("/discovery/test-connection", json=payload)
    
    print(f"\n   Status Code: {response.status_code}")
    
    if response.status_code == 200:
        print("   ✅ API connection test SUCCESSFUL!")
    elif response.status_code == 503:
        detail = response.json().get("detail", "")
        
        if "IM002" in detail:
            print("   ❌ IM002 error in API endpoint")
            print("   This is unexpected if previous tests passed!")
        elif "login" in detail.lower() or "28000" in detail:
            print("   ⚠️  Authentication failed (but API and driver work ✅)")
        else:
            print(f"   ⚠️  Service unavailable: {detail}")
    else:
        print(f"   ⚠️  Unexpected status code")
        print(f"   Response: {response.json()}")
    
except Exception as e:
    print(f"\n❌ API test failed: {type(e).__name__}: {e}")

print("\n" + "=" * 70)
print("DIAGNOSTIC COMPLETE")
print("=" * 70)
print("\nFor more information, see: docs/SQL_SERVER_CONNECTION_TROUBLESHOOTING.md")
