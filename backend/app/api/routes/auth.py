from fastapi import APIRouter, Depends, HTTPException, Response, Request
from fastapi.responses import RedirectResponse
from app.core.config import settings
from app.core.security import create_access_token, encrypt_value
from app.database.connection import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserResponse
from app.services.github_service import GitHubService

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.get("/github/login")
async def github_login():
    github_url = (
        f"https://github.com/login/oauth/authorize"
        f"?client_id={settings.GITHUB_CLIENT_ID}"
        f"&redirect_uri={settings.GITHUB_REDIRECT_URI}"
        f"&scope=read:user,user:email,repo,workflow"
    )
    return {"url": github_url}

@router.get("/github/callback")
async def github_callback(code: str, db = Depends(get_db)):
    token = await GitHubService.exchange_code_for_token(
        settings.GITHUB_CLIENT_ID,
        settings.GITHUB_CLIENT_SECRET,
        code
    )
    if not token:
        return RedirectResponse(url=f"{settings.FRONTEND_URL}/login?error=oauth_failed")

    profile = await GitHubService.get_user_profile(token)
    if not profile or "id" not in profile:
        return RedirectResponse(url=f"{settings.FRONTEND_URL}/login?error=profile_failed")

    user_repo = UserRepository(db)
    user = await user_repo.get_by_github_id(str(profile["id"]))
    enc_token = encrypt_value(token)

    if not user:
        user = User(
            github_id=str(profile["id"]),
            username=profile.get("login", "unknown"),
            email=profile.get("email"),
            avatar_url=profile.get("avatar_url"),
            access_token_enc=enc_token
        )
        user = await user_repo.create(user)
    else:
        user.username = profile.get("login", user.username)
        user.email = profile.get("email", user.email)
        user.avatar_url = profile.get("avatar_url", user.avatar_url)
        user.access_token_enc = enc_token
        user = await user_repo.update(user)

    jwt_token = create_access_token(user.id)
    response = RedirectResponse(url=f"{settings.FRONTEND_URL}/dashboard?token={jwt_token}")
    response.set_cookie(
        key="access_token",
        value=jwt_token,
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=60 * 60 * 24 * 7
    )
    return response

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(key="access_token")
    return {"message": "Logged out successfully"}

