"""Settings API — read-only view of backend configuration."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.config import get_settings
from app.models.entities import User
from app.security.deps import get_current_user

router = APIRouter(prefix="/settings", tags=["settings"])


class SettingsOut(BaseModel):
    llm_provider: str
    ollama_model: str
    # Internal addresses and paths: ``null`` for non-admin callers.
    ollama_base_url: str | None
    backup_dir: str | None
    backup_keep: int
    safe_update_batch_size: int
    credential_encryption_key_set: bool


@router.get("", response_model=SettingsOut)
def get_settings_view(
    user: User = Depends(get_current_user),
) -> SettingsOut:
    s = get_settings()
    is_admin = user.role == "admin"
    return SettingsOut(
        llm_provider=s.llm_provider,
        ollama_model=s.ollama_model,
        ollama_base_url=s.ollama_base_url if is_admin else None,
        backup_dir=s.backup_dir if is_admin else None,
        backup_keep=s.backup_keep,
        safe_update_batch_size=s.safe_update_batch_size,
        credential_encryption_key_set=bool(s.credential_encryption_key),
    )
