from typing import Tuple

TRANSIENT_CATEGORIES = {
    "IMAGE_PULL_FAILED",
    "PORT_ALLOCATION_FAILED",
    "HEALTH_CHECK_TIMEOUT",
}

SUGGESTED_FIXES = {
    "MISSING_DOCKERFILE": (
        "BUILD",
        "No Dockerfile was found at the configured build path. Add a Dockerfile to your repository or use NexDeploy's auto-generated template in Project Settings.",
    ),
    "INVALID_BUILD_CONTEXT": (
        "BUILD",
        "The Docker build context path is invalid or missing expected files. Verify your repository root and Dockerfile COPY paths.",
    ),
    "CI_BUILD_FAILED": (
        "BUILD",
        "GitHub Actions failed during dependency install, tests, or Docker build. Inspect the workflow run logs and verify your build command.",
    ),
    "VULNERABILITY_POLICY_BLOCKED": (
        "SECURITY_SCAN",
        "Trivy detected critical vulnerabilities in the built image. Update base images or dependencies and re-run the build.",
    ),
    "GHCR_AUTH_FAILED": (
        "GHCR_PULL",
        "GHCR denied access to pull the image. Ensure the repository package is public or run `docker login ghcr.io` on the deployment agent host.",
    ),
    "IMAGE_PULL_FAILED": (
        "GHCR_PULL",
        "Could not pull the Docker image from GHCR. Verify the image tag exists, Docker Desktop is running, and network connectivity is available.",
    ),
    "PORT_ALLOCATION_FAILED": (
        "PORT_ALLOCATION",
        "No free localhost port was available in the agent port range (3100-3200). Stop unused containers or expand the port range in agent config.",
    ),
    "CONTAINER_START_FAILED": (
        "CONTAINER_START",
        "Docker failed to start the container. Check start command, exposed port configuration, and required environment variables.",
    ),
    "HEALTH_CHECK_TIMEOUT": (
        "HEALTH_CHECK",
        "The container started but did not respond to HTTP health probes in time. Verify your app listens on 0.0.0.0:<port> and check the configured health check path.",
    ),
    "CONTAINER_CRASH": (
        "RUNTIME",
        "The container exited unexpectedly after starting. Review application logs for uncaught exceptions or missing environment variables.",
    ),
}


def classify_failure(error_message: str = "", explicit_category: str = None, explicit_stage: str = None) -> Tuple[str, str, str]:
    """Classify a failure message into (failure_stage, failure_category, suggested_fix)."""
    if explicit_category and explicit_category in SUGGESTED_FIXES:
        stage, fix = SUGGESTED_FIXES[explicit_category]
        return explicit_stage or stage, explicit_category, fix

    msg = (error_message or "").lower()

    if "dockerfile" in msg and ("no such file" in msg or "missing" in msg or "not found" in msg):
        cat = "MISSING_DOCKERFILE"
    elif "build context" in msg or "copy failed" in msg:
        cat = "INVALID_BUILD_CONTEXT"
    elif "trivy" in msg or "vulnerability" in msg or "cve-" in msg:
        cat = "VULNERABILITY_POLICY_BLOCKED"
    elif "unauthorized" in msg or "denied" in msg or "authentication required" in msg:
        cat = "GHCR_AUTH_FAILED"
    elif "pull" in msg or "manifest unknown" in msg or "image" in msg and "not found" in msg:
        cat = "IMAGE_PULL_FAILED"
    elif "port" in msg and ("allocated" in msg or "range" in msg or "in use" in msg):
        cat = "PORT_ALLOCATION_FAILED"
    elif "health check" in msg or "health probe" in msg or "timed out" in msg:
        cat = "HEALTH_CHECK_TIMEOUT"
    elif "exited" in msg or "crash" in msg or "oom" in msg:
        cat = "CONTAINER_CRASH"
    elif "github actions" in msg or "ci" in msg or "build" in msg:
        cat = "CI_BUILD_FAILED"
    else:
        cat = "CONTAINER_START_FAILED"

    stage, fix = SUGGESTED_FIXES[cat]
    return explicit_stage or stage, cat, fix


def is_transient_failure(category: str) -> bool:
    return category in TRANSIENT_CATEGORIES
