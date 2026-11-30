"""Test /discovery/test-connection endpoint with real backend."""
import sys
import requests
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

def test_api_connection():
    """Test connection through the actual API endpoint."""
    print("=" * 60)
    print("Testing API Endpoint /discovery/test-connection")
    print("=" * 60)
    
    # First, register or login to get a token
    backend_url = "http://127.0.0.1:8765"
    
    print(f"\n1. Checking backend health...")
    try:
        response = requests.get(f"{backend_url}/health", timeout=5)
        if response.status_code == 200:
            print(f"   ✓ Backend is running")
        else:
            print(f"   ✗ Backend health check failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"   ✗ Cannot reach backend: {e}")
        return False
    
    print(f"\n2. Attempting to login/register...")
    # Try to register first (might fail if user exists, that's ok)
    try:
        reg_response = requests.post(
            f"{backend_url}/auth/register",
            json={
                "username": "test_user",
                "password": "Test@1234",
                "is_admin": False
            },
            timeout=5
        )
        if reg_response.status_code in [200, 201]:
            print(f"   ✓ User registered successfully")
        elif reg_response.status_code == 400:
            print(f"   ℹ User already exists (that's ok)")
        else:
            print(f"   ⚠ Registration status: {reg_response.status_code}")
    except Exception as e:
        print(f"   ⚠ Registration request failed: {e}")
    
    # Now login
    try:
        login_response = requests.post(
            f"{backend_url}/auth/login",
            json={
                "username": "test_user",
                "password": "Test@1234"
            },
            timeout=5
        )
        if login_response.status_code == 200:
            token = login_response.json()["access_token"]
            print(f"   ✓ Login successful, token obtained")
        else:
            print(f"   ✗ Login failed: {login_response.status_code}")
            print(f"   Response: {login_response.text}")
            return False
    except Exception as e:
        print(f"   ✗ Login request failed: {e}")
        return False
    
    print(f"\n3. Testing SQL Server connection via API...")
    
    # Connection details for the real SQL Server
    connection_details = {
        "host": "127.0.0.1",
        "port": 1434,
        "auth_type": "sql",
        "username": "sa",
        "password": "Aa1!04438c70654d40c58a7bfb154135fffa!",
        "database": None,
        "driver": "ODBC Driver 18 for SQL Server",
        "encrypt": True,
        "trust_server_certificate": True,
        "timeout_seconds": 5
    }
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    try:
        test_response = requests.post(
            f"{backend_url}/discovery/test-connection",
            json=connection_details,
            headers=headers,
            timeout=10
        )
        
        print(f"   Status code: {test_response.status_code}")
        print(f"   Response: {test_response.text}")
        
        if test_response.status_code == 200:
            result = test_response.json()
            if result.get("success"):
                print(f"   ✓ Connection test PASSED via API")
            else:
                print(f"   ✗ Connection test failed: {result}")
                return False
        else:
            print(f"   ✗ Connection test returned non-200 status")
            return False
    except Exception as e:
        print(f"   ✗ Connection test request failed: {e}")
        return False
    
    print(f"\n4. Testing list databases via API...")
    try:
        db_response = requests.post(
            f"{backend_url}/discovery/databases",
            json=connection_details,
            headers=headers,
            timeout=10
        )
        
        if db_response.status_code == 200:
            databases = db_response.json()["databases"]
            print(f"   ✓ Found {len(databases)} databases:")
            for db in databases:
                print(f"      - {db}")
        else:
            print(f"   ✗ List databases failed: {db_response.status_code}")
            print(f"   Response: {db_response.text}")
            return False
    except Exception as e:
        print(f"   ✗ List databases request failed: {e}")
        return False
    
    print("\n" + "=" * 60)
    print("✓ ALL API TESTS PASSED!")
    print("=" * 60)
    return True

if __name__ == "__main__":
    success = test_api_connection()
    sys.exit(0 if success else 1)
