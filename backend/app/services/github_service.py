import httpx
from typing import List, Dict, Any, Optional
from app.core.security import decrypt_value

class GitHubService:
    @staticmethod
    async def exchange_code_for_token(client_id: str, client_secret: str, code: str) -> Optional[str]:
        async with httpx.AsyncClient() as client:
            res = await client.post(
                "https://github.com/login/oauth/access_token",
                headers={"Accept": "application/json"},
                data={
                    "client_id": client_id,
                    "client_secret": client_secret,
                    "code": code,
                },
                timeout=15.0
            )
            if res.status_code == 200:
                data = res.json()
                return data.get("access_token")
        return None

    @staticmethod
    async def get_user_profile(token: str) -> Optional[Dict[str, Any]]:
        async with httpx.AsyncClient() as client:
            res = await client.get(
                "https://api.github.com/user",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Accept": "application/vnd.github.v3+json",
                    "User-Agent": "NexDeploy"
                },
                timeout=15.0
            )
            if res.status_code == 200:
                return res.json()
        return None

    @staticmethod
    async def get_user_repositories(token: str) -> List[Dict[str, Any]]:
        async with httpx.AsyncClient() as client:
            res = await client.get(
                "https://api.github.com/user/repos?type=all&sort=updated&per_page=100",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Accept": "application/vnd.github.v3+json",
                    "User-Agent": "NexDeploy"
                },
                timeout=15.0
            )
            if res.status_code == 200:
                return res.json()
        return []

    @staticmethod
    async def get_branches(token: str, owner: str, repo: str) -> List[str]:
        async with httpx.AsyncClient() as client:
            res = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}/branches",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Accept": "application/vnd.github.v3+json",
                    "User-Agent": "NexDeploy"
                },
                timeout=15.0
            )
            if res.status_code == 200:
                branches = res.json()
                return [b["name"] for b in branches]
        return ["main"]

    @staticmethod
    async def get_repo_contents(token: str, owner: str, repo: str, path: str = "", ref: str = "main") -> List[Dict[str, Any]]:
        async with httpx.AsyncClient() as client:
            url = f"https://api.github.com/repos/{owner}/{repo}/contents/{path}"
            if ref:
                url += f"?ref={ref}"
            res = await client.get(
                url,
                headers={
                    "Authorization": f"Bearer {token}",
                    "Accept": "application/vnd.github.v3+json",
                    "User-Agent": "NexDeploy"
                },
                timeout=15.0
            )
            if res.status_code == 200:
                data = res.json()
                return data if isinstance(data, list) else [data]
        return []

    @staticmethod
    async def get_file_content(token: str, owner: str, repo: str, file_path: str, ref: str = "main") -> Optional[str]:
        import base64
        async with httpx.AsyncClient() as client:
            res = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}/contents/{file_path}?ref={ref}",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Accept": "application/vnd.github.v3+json",
                    "User-Agent": "NexDeploy"
                },
                timeout=15.0
            )
            if res.status_code == 200:
                data = res.json()
                if "content" in data:
                    try:
                        return base64.b64decode(data["content"]).decode("utf-8")
                    except Exception:
                        return None
        return None
