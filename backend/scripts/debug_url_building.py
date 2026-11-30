"""Debug URL building process."""
import sys
from pathlib import Path
import urllib.parse

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database.url import build_mssql_url
from app.schemas.discovery import ConnectionDetails
from pydantic import SecretStr
from sqlalchemy import create_engine, text

def debug_url():
    """Debug the URL building process."""
    print("=" * 70)
    print("Debugging URL Building Process")
    print("=" * 70)
    
    details = ConnectionDetails(
        host="127.0.0.1",
        port=1434,
        auth_type="sql",
        username="sa",
        password=SecretStr("Aa1!04438c70654d40c58a7bfb154135fffa!"),
        database=None,
        driver="ODBC Driver 18 for SQL Server",
        encrypt=True,
        trust_server_certificate=True,
        timeout_seconds=5
    )
    
    print("\n1. Building URL...")
    url = build_mssql_url(details)
    
    print(f"\n2. URL Object Analysis:")
    print(f"   Drivername: {url.drivername}")
    print(f"   Host: {url.host}")
    print(f"   Port: {url.port}")
    print(f"   Database: {url.database}")
    print(f"   Username: {url.username}")
    print(f"   Has query params: {bool(url.query)}")
    
    if url.query:
        print(f"\n3. Query Parameters:")
        for key, value in url.query.items():
            # Only show first 100 chars of odbc_connect
            if key == "odbc_connect":
                print(f"   {key}: {value[:100]}...")
                print(f"   Full length: {len(value)} characters")
                # Parse the ODBC string
                print(f"\n4. ODBC Connection String Parts:")
                parts = value.split(';')
                for part in parts:
                    if part.strip():
                        if 'PWD=' in part:
                            print(f"      PWD=**REDACTED**")
                        else:
                            print(f"      {part}")
            else:
                print(f"   {key}: {value}")
    
    print(f"\n5. String representation:")
    url_str = str(url)
    # Redact password in output
    if 'PWD=' in url_str:
        import re
        url_str = re.sub(r'PWD=[^;]+', 'PWD=**REDACTED**', url_str)
    print(f"   {url_str[:200]}")
    
    print(f"\n6. Attempting to create engine...")
    try:
        engine = create_engine(url, pool_pre_ping=True)
        print(f"   ✓ Engine created successfully")
        
        print(f"\n7. Attempting to connect...")
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1")).scalar()
            print(f"   ✓ Connection successful, result: {result}")
            
            # Try a real query
            version = conn.execute(text("SELECT @@VERSION")).scalar()
            print(f"   ✓ SQL Server version: {version[:80]}")
    except Exception as e:
        print(f"   ✗ Connection failed: {e}")
        print(f"   Error type: {type(e).__name__}")
    
    print("\n" + "=" * 70)

if __name__ == "__main__":
    debug_url()
