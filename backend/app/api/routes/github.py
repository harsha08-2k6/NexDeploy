from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.project import RepositoryAnalysisRequest, RepositoryAnalysisResponse
from app.services.github_service import GitHubService
from app.services.project_service import ProjectService
from app.core.security import decrypt_value
from app.core.config import settings

router = APIRouter(prefix="/github", tags=["GitHub"])

def _get_token(user: User) -> str:
    return decrypt_value(user.access_token_enc) if user.access_token_enc else ""

@router.get("/repositories")
async def list_repositories(current_user: User = Depends(get_current_user)):
    token = _get_token(current_user)
    if not token:
        return []
    repos = await GitHubService.get_user_repositories(token)
    return repos

@router.get("/repositories/{owner}/{repo}/branches")
async def list_branches(owner: str, repo: str, current_user: User = Depends(get_current_user)):
    token = _get_token(current_user)
    branches = await GitHubService.get_branches(token, owner, repo)
    return branches

@router.get("/repositories/{owner}/{repo}/contents")
async def get_contents(owner: str, repo: str, path: str = "", ref: str = "main", current_user: User = Depends(get_current_user)):
    token = _get_token(current_user)
    contents = await GitHubService.get_repo_contents(token, owner, repo, path, ref)
    return contents

@router.post("/analyze", response_model=RepositoryAnalysisResponse)
async def analyze_repository(req: RepositoryAnalysisRequest, current_user: User = Depends(get_current_user)):
    token = _get_token(current_user)
    analysis = await ProjectService.analyze_repository(token, req.owner, req.repo, req.branch or "main")
    workflow = ProjectService.generate_github_workflow(req.owner, req.repo, req.branch or "main", "new-project", settings.BACKEND_URL)
    analysis["workflow_content"] = workflow
    return analysis
