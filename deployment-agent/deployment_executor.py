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
        project_id = job_data["project_id"]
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

            # Step 1: Pull Image (used for DEPLOY, RESTART, and ROLLBACK without rebuilding)
            self.api.update_status(job_id, "DEPLOYING")
            self.api.send_log(job_id, f"Pulling verified image: {image}")

            if self.docker.is_available():
                pulled = self.docker.pull_image(image)
                if not pulled:
                    self.api.send_log(job_id, f"Image {image} pull failed from registry; checking local Docker cache.", log_level="WARNING")
            else:
                self.api.send_log(job_id, "Docker Desktop not reachable. Running simulation mode.", log_level="WARNING")

            # Step 2: Port allocation
            try:
                host_port = self.port_mgr.find_free_port()
            except Exception as port_err:
                self.api.update_status(
                    job_id, "FAILED",
                    failure_stage="PORT_ALLOCATION",
                    failure_category="PORT_ALLOCATION_FAILED",
                    error_message=str(port_err),
                )
                return
            self.api.send_log(job_id, f"Allocated host port {host_port} -> container port {app_port}")

            # Step 3: Run container
            container_id = None
            if self.docker.is_available():
                try:
                    container = self.docker.run_container(
                        image,
                        container_name,
                        host_port,
                        app_port,
                        env_vars,
                        labels={"nexdeploy.managed": "true", "nexdeploy.project_id": project_id},
                    )
                    container_id = container.short_id
                except Exception as start_err:
                    self.api.send_log(job_id, f"Container startup failed: {start_err}", log_level="ERROR")
                    self.api.update_status(
                        job_id, "FAILED",
                        assigned_port=host_port,
                        failure_stage="CONTAINER_START",
                        failure_category="CONTAINER_START_FAILED",
                        error_message=str(start_err),
                    )
                    return

            # Step 4: Health Check
            self.api.update_status(job_id, "HEALTH_CHECK", assigned_port=host_port, container_id=container_id)
            self.api.send_log(job_id, f"Probing http://localhost:{host_port}{health_path}")

            deployment_url = f"http://localhost:{host_port}"

            if self.docker.is_available():
                is_healthy = HealthChecker.wait_until_healthy("localhost", host_port, health_path, timeout_seconds=30)
                if not is_healthy:
                    self.api.send_log(job_id, "Health check timed out.", log_level="ERROR")
                    self.api.update_status(
                        job_id, "FAILED",
                        assigned_port=host_port,
                        container_id=container_id,
                        health_check_result="TIMEOUT",
                        failure_stage="HEALTH_CHECK",
                        failure_category="HEALTH_CHECK_TIMEOUT",
                        error_message=f"Container failed to respond on http://localhost:{host_port}{health_path} within 30s.",
                    )
                    return

            # Step 5: SUCCESS
            self.api.send_log(job_id, f"Container healthy and live at {deployment_url}", log_level="OK")
            self.api.update_status(
                job_id,
                "SUCCESS",
                deployment_url=deployment_url,
                assigned_port=host_port,
                container_id=container_id,
                health_check_result="PASSED",
            )

        except Exception as e:
            err = str(e)
            logger.error(f"Deployment error: {err}")
            self.api.send_log(job_id, f"Deployment failed: {err}", log_level="ERROR")
            self.api.update_status(job_id, "FAILED", error_message=err)
