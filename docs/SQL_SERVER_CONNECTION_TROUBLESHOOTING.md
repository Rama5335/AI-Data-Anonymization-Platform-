# SQL Server Connection Troubleshooting Guide

## Overview
This guide helps diagnose and resolve SQL Server connection issues with the AI Data Anonymization Platform.

## Common Error: IM002 (Driver Not Found)

### What is IM002?
Error IM002 ("Data source name not found and no default driver specified") typically means:
1. The ODBC driver is not installed
2. The driver name in the connection string doesn't match the installed driver
3. URL encoding issues with the driver name

### Solution Implemented

The platform has been updated to use the `odbc_connect` parameter with SQLAlchemy, which passes a pre-built ODBC connection string directly to pyodbc. This avoids URL encoding issues.

**Connection String Format:**
```
DRIVER={ODBC Driver 18 for SQL Server};
SERVER=host,port;
DATABASE=database_name;
UID=username;
PWD=password;
Encrypt=yes;
TrustServerCertificate=yes;
Connection Timeout=5
```

## Testing Your Connection

### 1. Verify ODBC Driver Installation

Run this Python script in your backend virtual environment:

```python
import pyodbc
print("Installed ODBC drivers:")
for driver in pyodbc.drivers():
    print(f"  - {driver}")
```

You should see: `ODBC Driver 18 for SQL Server`

### 2. Test Direct pyodbc Connection

```python
import pyodbc

conn_str = (
    "DRIVER={ODBC Driver 18 for SQL Server};"
    "SERVER=127.0.0.1,1434;"
    "DATABASE=master;"
    "UID=sa;"
    "PWD=YourActualPassword;"
    "Encrypt=yes;"
    "TrustServerCertificate=yes;"
    "Connection Timeout=5;"
)

try:
    conn = pyodbc.connect(conn_str)
    print("✅ Connection successful!")
    conn.close()
except pyodbc.Error as e:
    error_code = e.args[0] if e.args else "Unknown"
    print(f"Error Code: {error_code}")
    print(f"Error: {e}")
```

### 3. Expected Results

- **IM002 Error**: Driver not found → Install ODBC Driver 18
- **28000 Error**: Login failed → Check username/password (but connection reached SQL Server ✅)
- **Connection Timeout**: Check if SQL Server container is running and port 1434 is accessible

### 4. Test via API

Use curl or Postman to test the `/discovery/test-connection` endpoint:

```bash
curl -X POST http://localhost:8765/discovery/test-connection \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "host": "127.0.0.1",
    "port": 1434,
    "auth_type": "sql",
    "username": "sa",
    "password": "YourActualPassword",
    "database": "master",
    "driver": "ODBC Driver 18 for SQL Server",
    "encrypt": true,
    "trust_server_certificate": true,
    "timeout_seconds": 5
  }'
```

**Expected responses:**
- `200 OK` → Connection successful
- `503 Service Unavailable` with "Login failed" → Authentication issue (but driver works ✅)
- `503 Service Unavailable` with "IM002" → Driver issue (needs investigation)

## SQL Server Container Setup

Ensure your SQL Server container is running:

```bash
docker ps | grep mssql
```

You should see: `ai-anonymizer-mssql-week6` listening on port `1434`

To start the container:
```bash
docker compose -f docker/docker-compose.yml up -d mssql
```

## Getting the Correct SA Password

The SA password is configured in `docker/docker-compose.yml` under the `MSSQL_SA_PASSWORD` environment variable.

**Security Note**: Never log or expose passwords in error messages or responses.

## Code Changes Summary

### Files Modified:
1. **backend/app/database/url.py**
   - Changed from URL query parameters to `odbc_connect` parameter
   - Builds complete ODBC connection string
   - Escapes special characters in passwords

2. **backend/tests/test_url_and_table_mapping.py**
   - Added 6 comprehensive tests including regression test for SQLAlchemy compatibility
   - All tests passing ✅

### Connection Flow:
```
POST /discovery/test-connection
  ↓
discovery.py → _open_client()
  ↓
url.py → build_mssql_url()
  ↓
mssql.py → MssqlDiscoveryClient.__init__()
  ↓
SQLAlchemy create_engine() with odbc_connect parameter
  ↓
pyodbc.connect() with ODBC connection string
  ↓
SQL Server
```

## Verification

All tests passing:
- ✅ `test_url_and_table_mapping.py`: 6/6 passed
- ✅ `test_discovery_api.py`: 15/15 passed
- ✅ `test_servers_api.py`: 15/15 passed (1 skipped - local probe test)
- ✅ Frontend lint: no errors
- ✅ Frontend build: successful

## Still Getting IM002?

If you still see IM002 errors after verification:

1. **Check the exact error message** - Sometimes IM002 appears with other errors
2. **Verify driver name exactly matches** - Run `pyodbc.drivers()` to confirm
3. **Check Windows ODBC Data Source Administrator** - 32-bit vs 64-bit driver mismatch
4. **Try without DATABASE parameter** - Some configurations require connecting to server first
5. **Check SQL Server Browser service** - Required for named instances

## Contact

If issues persist, provide:
1. Output of `pyodbc.drivers()`
2. Complete error message (with passwords redacted)
3. SQL Server version and container status
4. Python version and virtual environment path
