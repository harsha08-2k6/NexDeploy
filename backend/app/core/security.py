import base64
import hashlib
from datetime import datetime, timedelta, timezone
from typing import Any, Optional, Union
from jose import jwt
from cryptography.fernet import Fernet
from app.core.config import settings

ALGORITHM = "HS256"

# Derive 32-byte key for Fernet
def _get_fernet() -> Fernet:
    hasher = hashlib.sha256()
    hasher.update(settings.ENCRYPTION_KEY.encode('utf-8'))
    key = base64.urlsafe_b64encode(hasher.digest())
    return Fernet(key)

def encrypt_value(data: str) -> str:
    if not data:
        return ""
    f = _get_fernet()
    return f.encrypt(data.encode('utf-8')).decode('utf-8')

def decrypt_value(token: str) -> str:
    if not token:
        return ""
    try:
        f = _get_fernet()
        return f.decrypt(token.encode('utf-8')).decode('utf-8')
    except Exception:
        return ""

def create_access_token(subject: Union[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {"exp": expire, "sub": str(subject)}
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Optional[dict]:
    try:
        decoded = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
        return decoded
    except Exception:
        return None

def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode('utf-8')).hexdigest()
