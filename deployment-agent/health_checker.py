import time
import httpx
import logging

logger = logging.getLogger("agent.health")

class HealthChecker:
    @staticmethod
    def wait_until_healthy(host: str, port: int, path: str = "/", timeout_seconds: int = 60, interval: int = 3) -> bool:
        clean_path = ("/" + path.lstrip("/")) if path else "/"
        url = f"http://{host}:{port}{clean_path}"
        start = time.time()

        while time.time() - start < timeout_seconds:
            try:
                with httpx.Client(timeout=2.0) as client:
                    res = client.get(url)
                    # Any response from 200 to 399 or 404 indicates container server is active and listening
                    if res.status_code < 500:
                        logger.info(f"Health check succeeded on {url} (status: {res.status_code})")
                        return True
            except Exception:
                pass
            time.sleep(interval)

        logger.error(f"Health check timed out after {timeout_seconds}s for {url}")
        return False
