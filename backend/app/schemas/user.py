from datetime import datetime
from typing import Optional
from pydantic import BaseModel

class UserBase(BaseModel):
    username: str
    email: Optional[str] = None
    avatar_url: Optional[str] = None

class UserCreate(UserBase):
    github_id: str
    access_token_enc: Optional[str] = None

class UserResponse(UserBase):
    id: str
    github_id: str
    created_at: datetime

    class Config:
        from_attributes = True
