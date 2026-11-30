"""Simulate browser POST request to test-connection endpoint."""
import sys
import requests
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

def test_browser_connection():
    """Test connection exactly as the browser would."""
    print("=" * 70)
    print("Simulating Browser Request")
    print("=" * 70)
    
    backend_url = "http://127.0.0.1:8765"
    
    # First register/login to get token
    print("\n1. Registering/logging in...")
    try:
        reg_response = requests.post(
            f"{backend_url}/auth/register",
            json={"username": "browser_test", "password": "Test@1234"},
            timeout=5
        )
    except:
        pass  # User might exist
    
    login_response = requests.post(
        f"{backend_url}/auth/login",
        json={"username": "browser_test", "password": "Test@1234"},
        timeout=5
    )
    
    if login_response.status_code != 200:
        print(f"   ✗ Login failed: {login_response.status_code}")
        return False
    
    token = login_response.json()["access_token"]
    print(f"   ✓ Login successful")
    
    # Now test connection with real credentials
    print("\n2. Testing SQL Server connection...")
    
    # This is exactly what the browser sends
    connection_details = {
        "host": "127.0.0.1",
        "port": 1434,
        "auth_type": "sql",
        "username": "sa",
        "password": "Aa1!04438c70654d40c58a7bfb154135fffa!",
        # Optional fields with defaults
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
    
    print(f"\n   Sending request to: {backend_url}/discovery/test-connection")
    print(f"   Password length: {len(connection_details['password'])}")
    print(f"   Password contains exclamation marks: {'!' in connection_details['password']}")
    
    try:
        test_response = requests.post(
            f"{backend_url}/discovery/test-connection",
            json=connection_details,
            headers=headers,
            timeout=10
        )
        
        print(f"\n3. Response:")
        print(f"   Status code: {test_response.status_code}")
        print(f"   Response headers: {dict(test_response.headers)}")
        print(f"   Response body: {test_response.text[:500]}")
        
        if test_response.status_code == 200:
            print(f"\n   ✓✓✓ SUCCESS! Connection test passed via browser simulation")
            return True
        elif test_response.status_code == 503:
            body = test_response.json()
            detail = body.get("detail", "")
            print(f"\n   ✗✗✗ FAILED with 503")
            print(f"   Error detail: {detail}")
            
            # Check for specific errors
            if "IM002" in detail:
                print(f"\n   >>> This is the IM002 error - driver not found or connection string malformed")
            elif "28000" in detail or "Login failed" in detail:
                print(f"\n   >>> This is a login error - driver works, but credentials are wrong")
            elif "PWD" in detail:
                print(f"\n   >>> This is a PWD attribute error - password encoding issue")
            
            return False
        else:
            print(f"\n   ✗ Unexpected status code")
            return False
            
    except Exception as e:
        print(f"\n   ✗ Request failed with exception: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = test_browser_connection()
    sys.exit(0 if success else 1)
