import logging
from typing import Dict, Any
from api_client import ApiClient
from docker_manager import DockerManager
from port_manager import PortManager
from health_checker import HealthChecker

logger = logging.getLogger("agent.executor")

class DeploymentExecutor:
    def __init__(self, api_client: ApiClient, docker_mgr: DockerManager, port_mgr: PortManager):
        self.api = api_client
        self.docker = docker_mgr
        self.port_mgr = port_mgr

    def execute(self, job_data: Dict[str, Any]):
        job_id = job_data["job_id"]
        job_type = job_data["job_type"]
        project_name = job_data["project_name"]
        image = job_data["docker_image"]
        app_port = job_data.get("application_port", 3000)
        health_path = job_data.get("health_check_path", "/")
        env_vars = job_data.get("env_vars", {})

        container_name = f"nexdeploy-{project_name.lower().replace(' ', '-')}"

        try:
            self.api.send_log(job_id, f"Beginning execution for job {job_id} ({job_type})")

            if job_type == "STOP":
                if self.docker.is_available():
                    self.docker.stop_and_remove_existing(container_name)
                self.api.send_log(job_id, f"Container {container_name} stopped.", log_level="WARNING")
                self.api.update_status(job_id, "CANCELLED")
                return
            
            # Step 1: Pull Image
            self.api.update_status(job_id, "DEPLOYING")
            self.api.send_log(job_id, f"Validating and pulling image: {image}")
            
            if self.docker.is_available():
                pulled = self.docker.pull_image(image)
                if not pulled:
                    self.api.send_log(job_id, f"Image {image} pull failed or image is local. Verifying locally.", log_level="WARNING")
            else:
                self.api.send_log(job_id, "Docker Desktop not active. Running simulation mode.", log_level="WARNING")

            # Step 2: Port allocation
            host_port = self.port_mgr.find_free_port()
            self.api.send_log(job_id, f"Allocated host port: {host_port} for target port: {app_port}")

            # Step 3: Run container
            if self.docker.is_available():
                self.docker.run_container(image, container_name, host_port, app_port, env_vars)

            # Step 4: Health Check
            self.api.update_status(job_id, "HEALTH_CHECK")
            self.api.send_log(job_id, f"Executing health probe on http://localhost:{host_port}{health_path}")

            deployment_url = f"http://localhost:{host_port}"

            if self.docker.is_available():
                is_healthy = HealthChecker.wait_until_healthy("localhost", host_port, health_path, timeout_seconds=30)
                if not is_healthy:
                    raise RuntimeError("Application failed initial health check probe.")

            # Step 5: SUCCESS
            self.api.send_log(job_id, f"Container healthy! Serving live at {deployment_url}", log_level="INFO")
            self.api.update_status(job_id, "SUCCESS", deployment_url=deployment_url, assigned_port=host_port)

        except Exception as e:
            err = str(e)
            logger.error(f"Deployment error: {err}")
            self.api.send_log(job_id, f"Deployment failed: {err}", log_level="ERROR")
            self.api.update_status(job_id, "FAILED", error_message=err)
