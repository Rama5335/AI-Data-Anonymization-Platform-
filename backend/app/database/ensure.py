"""Create the application's own metadata database when it is missing.

Run by the container entrypoint before the migrations. A new SQL Server
container has no ``anonymizer_app`` database, so without this step the
migrations fail with error 4060 ("Cannot open database") and the API never
starts. Only the database named in ``DATABASE_URL`` is ever created; the
databases that are anonymized are not touched.
"""

from __future__ import annotations

import logging
import os

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from app.security.redaction import redact_text

logger = logging.getLogger(__name__)


def ensure_metadata_database(url_text: str) -> bool:
    """Create the database if needed. Return ``True`` when it was created."""
    url = make_url(url_text)
    if url.get_backend_name() != "mssql" or not url.database:
        return False
    # CREATE DATABASE cannot run inside a transaction.
    engine = create_engine(url.set(database="master"), isolation_level="AUTOCOMMIT")
    try:
        with engine.connect() as connection:
            found = connection.execute(text("SELECT DB_ID(:name)"), {"name": url.database}).scalar()
            if found is not None:
                return False
            quoted = url.database.replace("]", "]]")
            connection.execute(text(f"CREATE DATABASE [{quoted}]".replace(":", "\\:")))
            return True
    finally:
        engine.dispose()


def main() -> None:
    try:
        created = ensure_metadata_database(os.environ.get("DATABASE_URL", ""))
    except Exception as exc:  # noqa: BLE001 - the migration reports the real failure
        # For example a login without access to ``master``. The database may
        # well exist, so let the migration step decide.
        print(f"[ensure-db] Skipped: {type(exc).__name__}: {redact_text(str(exc))[:200]}")
        return
    print("[ensure-db] Database created." if created else "[ensure-db] Nothing to do.")


if __name__ == "__main__":
    main()
