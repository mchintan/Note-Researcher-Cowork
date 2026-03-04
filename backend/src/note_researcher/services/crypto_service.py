"""Encrypt/decrypt API keys at rest using Fernet symmetric encryption."""

import base64
import hashlib
import platform

from cryptography.fernet import Fernet

from ..config import settings


def _derive_key() -> bytes:
    """Derive a Fernet key from a machine-specific seed."""
    seed = f"{platform.node()}-{settings.resolved_data_dir}-note-researcher"
    key_bytes = hashlib.sha256(seed.encode()).digest()
    return base64.urlsafe_b64encode(key_bytes)


_fernet = Fernet(_derive_key())


def encrypt_key(plaintext: str) -> str:
    return _fernet.encrypt(plaintext.encode()).decode()


def decrypt_key(ciphertext: str) -> str:
    return _fernet.decrypt(ciphertext.encode()).decode()
