import docker
import logging
from datetime import datetime, timezone
from typing import Dict, Any, Optional, List

logger = logging.getLogger("agent.docker")

class DockerManager:
    def __init__(self):
        try:
            self.client = docker.from_env()
        except Exception as e:
            logger.warning(f"Could not connect to Docker daemon: {e}")
            self.client = None

    def is_available(self) -> bool:
        if not self.client:
            return False
        try:
            return self.client.ping()
        except Exception:
            return False

    def pull_image(self, image_name: str) -> bool:
        if not self.client:
            return False
        try:
            logger.info(f"Pulling Docker image: {image_name}")
            self.client.images.pull(image_name)
            return True
        except Exception as e:
            logger.error(f"Image pull failed for {image_name}: {e}")
            return False

    def stop_and_remove_existing(self, container_name: str):
        if not self.client:
            return
        try:
            c = self.client.containers.get(container_name)
            logger.info(f"Stopping existing container: {container_name}")
            c.stop(timeout=5)
            c.remove(force=True)
        except docker.errors.NotFound:
            pass
        except Exception as e:
            logger.warning(f"Container cleanup notice: {e}")

    def run_container(
        self,
        image_name: str,
        container_name: str,
        host_port: int,
        app_port: int,
        env_vars: Dict[str, str] = None,
        labels: Dict[str, str] = None,
    ) -> Any:
        if not self.client:
            raise RuntimeError("Docker daemon unavailable")

        self.stop_and_remove_existing(container_name)

        logger.info(f"Starting container {container_name} mapping {host_port}->{app_port}")
        container = self.client.containers.run(
            image=image_name,
            name=container_name,
            detach=True,
            ports={f"{app_port}/tcp": host_port},
            environment=env_vars or {},
            labels=labels or {},
            restart_policy={"Name": "unless-stopped"},
            mem_limit="512m",
        )
        return container

    def collect_nexdeploy_metrics(self) -> List[Dict[str, Any]]:
        if not self.is_available():
            return []
        metrics = []
        try:
            containers = self.client.containers.list(all=True, filters={"label": "nexdeploy.managed=true"})
            for c in containers:
                project_id = c.labels.get("nexdeploy.project_id")
                if not project_id:
                    continue
                attrs = c.attrs or {}
                state = attrs.get("State", {})
                restart_count = attrs.get("RestartCount", 0)
                status = c.status or "unknown"

                uptime_seconds = 0
                started_at = state.get("StartedAt")
                if started_at and status == "running":
                    try:
                        ts = started_at.split(".")[0].replace("Z", "")
                        dt = datetime.fromisoformat(ts).replace(tzinfo=timezone.utc)
                        uptime_seconds = max(0, int((datetime.now(timezone.utc) - dt).total_seconds()))
                    except Exception:
                        uptime_seconds = 0

                cpu_percent = None
                mem_usage_mb = None
                mem_limit_mb = None
                if status == "running":
                    try:
                        stats = c.stats(stream=False)
                        cpu_delta = stats["cpu_stats"]["cpu_usage"]["total_usage"] - stats["precpu_stats"]["cpu_usage"]["total_usage"]
                        sys_delta = stats["cpu_stats"].get("system_cpu_usage", 0) - stats["precpu_stats"].get("system_cpu_usage", 0)
                        online_cpus = stats["cpu_stats"].get("online_cpus") or len(stats["cpu_stats"]["cpu_usage"].get("percpu_usage", [1])) or 1
                        if sys_delta > 0 and cpu_delta >= 0:
                            cpu_percent = round((cpu_delta / sys_delta) * online_cpus * 100.0, 2)
                        mem_stats = stats.get("memory_stats", {})
                        if "usage" in mem_stats:
                            mem_usage_mb = round(mem_stats["usage"] / (1024 * 1024), 2)
                        if "limit" in mem_stats:
                            mem_limit_mb = round(mem_stats["limit"] / (1024 * 1024), 2)
                    except Exception:
                        pass

                metrics.append({
                    "project_id": project_id,
                    "container_id": c.short_id,
                    "container_status": status,
                    "cpu_percent": cpu_percent,
                    "memory_usage_mb": mem_usage_mb,
                    "memory_limit_mb": mem_limit_mb,
                    "uptime_seconds": uptime_seconds,
                    "restart_count": restart_count,
                })
        except Exception as e:
            logger.debug(f"Metric collection error: {e}")
        return metrics
