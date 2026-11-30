import docker
import logging
from typing import Dict, Any, Optional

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

    def run_container(self, image_name: str, container_name: str, host_port: int, app_port: int, env_vars: Dict[str, str] = None) -> Any:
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
            restart_policy={"Name": "unless-stopped"}
        )
        return container
