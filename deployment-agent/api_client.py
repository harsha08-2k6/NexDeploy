import httpx
import logging
from typing import Optional, Dict, Any

logger = logging.getLogger("agent.api")

class ApiClient:
    def __init__(self, base_url: str, agent_token: str = ""):
        self.base_url = base_url.rstrip("/")
        self.agent_token = agent_token

    def set_token(self, token: str):
        self.agent_token = token

    def _headers(self) -> Dict[str, str]:
        headers = {"Content-Type": "application/json"}
        if self.agent_token:
            headers["X-Agent-Token"] = self.agent_token
        return headers

    def register(self, agent_name: str, shared_secret: str) -> Optional[Dict[str, Any]]:
        try:
            with httpx.Client(timeout=10.0) as client:
                res = client.post(
                    f"{self.base_url}/agent/register",
                    json={"agent_name": agent_name, "shared_secret": shared_secret}
                )
                if res.status_code == 200:
                    return res.json()
                logger.error(f"Registration failed: {res.status_code} - {res.text}")
        except Exception as e:
            logger.error(f"Registration exception: {e}")
        return None

    def heartbeat(self) -> bool:
        try:
            with httpx.Client(timeout=5.0) as client:
                res = client.post(f"{self.base_url}/agent/heartbeat", headers=self._headers())
                return res.status_code == 200
        except Exception:
            return False

    def poll_jobs(self) -> Optional[Dict[str, Any]]:
        try:
            with httpx.Client(timeout=5.0) as client:
                res = client.get(f"{self.base_url}/agent/jobs", headers=self._headers())
                if res.status_code == 200:
                    return res.json()
        except Exception:
            pass
        return None

    def claim_job(self, job_id: str) -> Optional[Dict[str, Any]]:
        try:
            with httpx.Client(timeout=10.0) as client:
                res = client.post(f"{self.base_url}/agent/jobs/{job_id}/claim", headers=self._headers())
                if res.status_code == 200:
                    return res.json()
        except Exception as e:
            logger.error(f"Failed to claim job {job_id}: {e}")
        return None

    def update_status(
        self,
        job_id: str,
        status: str,
        deployment_url: Optional[str] = None,
        assigned_port: Optional[int] = None,
        container_id: Optional[str] = None,
        health_check_result: Optional[str] = None,
        failure_stage: Optional[str] = None,
        failure_category: Optional[str] = None,
        error_message: Optional[str] = None,
    ):
        try:
            with httpx.Client(timeout=10.0) as client:
                client.post(
                    f"{self.base_url}/agent/jobs/{job_id}/status",
                    headers=self._headers(),
                    json={
                        "status": status,
                        "deployment_url": deployment_url,
                        "assigned_port": assigned_port,
                        "container_id": container_id,
                        "health_check_result": health_check_result,
                        "failure_stage": failure_stage,
                        "failure_category": failure_category,
                        "error_message": error_message,
                    }
                )
        except Exception as e:
            logger.error(f"Failed to update status for job {job_id}: {e}")

    def send_log(self, job_id: str, message: str, log_type: str = "DEPLOYMENT", log_level: str = "INFO"):
        try:
            with httpx.Client(timeout=5.0) as client:
                client.post(
                    f"{self.base_url}/agent/jobs/{job_id}/logs",
                    headers=self._headers(),
                    json={"message": message, "log_type": log_type, "log_level": log_level}
                )
        except Exception:
            pass

    def send_metrics(self, payload: Dict[str, Any]):
        try:
            with httpx.Client(timeout=5.0) as client:
                client.post(f"{self.base_url}/agent/metrics", headers=self._headers(), json=payload)
        except Exception:
            pass
