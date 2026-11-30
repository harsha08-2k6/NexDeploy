import time
import logging
import sys
from config import config
from api_client import ApiClient
from docker_manager import DockerManager
from port_manager import PortManager
from deployment_executor import DeploymentExecutor

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] [Agent]: %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("agent.main")

def run_agent():
    logger.info("Initializing NexDeploy Local Deployment Agent...")
    api = ApiClient(config.BACKEND_URL)

    # 1. Register or load token (never log raw token)
    token = config.AGENT_TOKEN
    if not token:
        logger.info(f"Registering agent '{config.AGENT_NAME}' with control plane...")
        reg = api.register(config.AGENT_NAME, config.AGENT_SHARED_SECRET)
        if not reg:
            logger.error("Could not register agent. Exiting.")
            return
        token = reg["agent_token"]
        logger.info(f"Registered successfully. Agent ID: {reg['agent_id']}")

    api.set_token(token)
    docker_mgr = DockerManager()
    port_mgr = PortManager(config.PORT_RANGE_START, config.PORT_RANGE_END)
    executor = DeploymentExecutor(api, docker_mgr, port_mgr)

    logger.info("Agent listening for deployment jobs...")
    last_hb = 0
    last_metrics = 0

    while True:
        try:
            now = time.time()
            if now - last_hb > config.HEARTBEAT_INTERVAL_SECONDS:
                api.heartbeat()
                last_hb = now

            if now - last_metrics > 20:
                for m in docker_mgr.collect_nexdeploy_metrics():
                    api.send_metrics(m)
                last_metrics = now

            jobs_data = api.poll_jobs()
            if jobs_data and jobs_data.get("has_job"):
                job_id = jobs_data["job_id"]
                logger.info(f"Discovered pending job: {job_id}. Claiming...")
                claimed = api.claim_job(job_id)
                if claimed:
                    logger.info(f"Job {job_id} claimed. Starting execution.")
                    executor.execute(claimed)

            time.sleep(config.POLL_INTERVAL_SECONDS)
        except KeyboardInterrupt:
            logger.info("Agent shutting down.")
            break
        except Exception as e:
            logger.error(f"Loop error: {e}")
            time.sleep(config.POLL_INTERVAL_SECONDS)

if __name__ == "__main__":
    run_agent()
