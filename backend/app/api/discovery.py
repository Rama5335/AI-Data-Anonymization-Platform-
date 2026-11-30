"""Read-only MSSQL discovery endpoints.

Every route in this module is bounded by the same invariants:

* Only ``MssqlDiscoveryClient`` methods are exposed, and that client only
  issues fixed catalog queries.
* Connection details are validated by Pydantic and never logged.
* The client is disposed per-request so credentials live only for the
  lifetime of the HTTP call.
"""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.mssql import MssqlDiscoveryClient
from app.database.url import build_mssql_url
from app.models.entities import User
from app.schemas.discovery import (
    ConnectionDetails,
    ConnectionTestResult,
    DatabaseListResponse,
    ObjectListResponse,
    SchemaListResponse,
)
from app.security.deps import get_current_user
from app.security.redaction import redact_text

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/discovery", tags=["discovery"])

_ALLOWED_OBJECT_TYPES = frozenset({"TABLE", "VIEW"})


def _open_client(details: ConnectionDetails) -> MssqlDiscoveryClient:
    logger.info(
        f"Opening client: host={details.host}, port={details.port}, "
        f"driver={details.driver}, auth_type={details.auth_type}"
    )
    try:
        url = build_mssql_url(details)
        logger.info("URL built successfully")
    except ValueError as exc:
        logger.error(f"URL building failed: {exc}")
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    
    try:
        client = MssqlDiscoveryClient(url, details.timeout_seconds)
        logger.info("Client created successfully")
        return client
    except Exception as exc:
        logger.error(f"Client creation failed: {type(exc).__name__}: {str(exc)[:100]}")
        raise


@router.post("/test-connection", response_model=ConnectionTestResult)
def test_connection(
    details: ConnectionDetails, user: User = Depends(get_current_user)
) -> ConnectionTestResult:
    """Open and immediately release a connection; never touch target state."""
    logger.info("POST /discovery/test-connection called")
    client = _open_client(details)
    try:
        client.test_connection()
        logger.info("Connection test passed")
    except Exception as exc:  # noqa: BLE001 - surface any driver failure as 503
        logger.error(f"Connection test error: {type(exc).__name__}")
        raise HTTPException(
            status_code=503,
            # Driver errors can embed connection-string fragments (including
            # passwords); only a redacted message leaves the process.
            detail=f"Connection failed: {redact_text(str(exc))}",
        ) from exc
    finally:
        client.dispose()
    return ConnectionTestResult(success=True)


@router.post("/databases", response_model=DatabaseListResponse)
def list_databases(
    details: ConnectionDetails, user: User = Depends(get_current_user)
) -> DatabaseListResponse:
    """Return online, non-snapshot user databases on the target server."""
    client = _open_client(details)
    try:
        return DatabaseListResponse(databases=client.list_databases())
    except Exception as exc:  # noqa: BLE001 - surface any driver failure as 503
        raise HTTPException(
            status_code=503,
            detail=f"Could not list databases: {redact_text(str(exc))}",
        ) from exc
    finally:
        client.dispose()


@router.post("/schemas", response_model=SchemaListResponse)
def list_schemas(
    details: ConnectionDetails, user: User = Depends(get_current_user)
) -> SchemaListResponse:
    """Return user-defined schemas in the target database."""
    client = _open_client(details)
    try:
        return SchemaListResponse(schemas=client.list_schemas())
    except Exception as exc:  # noqa: BLE001 - surface any driver failure as 503
        raise HTTPException(
            status_code=503,
            detail=f"Could not list schemas: {redact_text(str(exc))}",
        ) from exc
    finally:
        client.dispose()


@router.post("/objects", response_model=ObjectListResponse)
def list_objects(
    details: ConnectionDetails,
    object_type: str = Query(..., pattern="^(TABLE|VIEW)$"),
    user: User = Depends(get_current_user),
) -> ObjectListResponse:
    """List tables or views via INFORMATION_SCHEMA.TABLES only."""
    if object_type not in _ALLOWED_OBJECT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="object_type must be one of: TABLE, VIEW.",
        )
    client = _open_client(details)
    try:
        objects = client.list_objects(object_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001 - surface any driver failure as 503
        raise HTTPException(
            status_code=503,
            detail=f"Could not list objects: {redact_text(str(exc))}",
        ) from exc
    finally:
        client.dispose()
    return ObjectListResponse(
        objects=[
            {
                "schema_name": obj.schema_name,
                "name": obj.name,
                "object_type": obj.object_type,
            }
            for obj in objects
        ]
    )
