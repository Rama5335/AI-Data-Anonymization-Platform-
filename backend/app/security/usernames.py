"""One definition of a valid username for every form and endpoint."""

import unicodedata

USERNAME_MIN = 3
USERNAME_MAX = 128


def normalize_username(value: str) -> str:
    """Trim the ends and use the composed (NFC) Unicode form.

    Two names that look identical (``Ö`` as one character or as ``O`` plus
    a combining mark) therefore become the same name.
    """
    return unicodedata.normalize("NFC", value).strip()


def validate_username(value: str) -> str:
    """Return the normalized username or raise ``ValueError``."""
    name = normalize_username(value)
    # Cc/Cf are control and invisible formatting characters (for example a
    # zero-width space), which would make two different names look equal.
    if any(unicodedata.category(ch) in {"Cc", "Cf"} for ch in name):
        raise ValueError("Username must not contain invisible characters.")
    if len(name) < USERNAME_MIN:
        raise ValueError(f"Username must be at least {USERNAME_MIN} characters.")
    if len(name) > USERNAME_MAX:
        raise ValueError(f"Username must be at most {USERNAME_MAX} characters.")
    return name
