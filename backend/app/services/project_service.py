import json
from typing import Dict, Any, Tuple, Optional
from app.services.github_service import GitHubService

FRAMEWORK_TEMPLATES = {
    "React + Vite": {
        "build_command": "npm run build",
        "start_command": "nginx -g 'daemon off;'",
        "port": 80,
        "health_check": "/",
        "dockerfile": """# Build Stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Production Stage
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
"""
    },
    "Node.js": {
        "build_command": "npm install",
        "start_command": "npm start",
        "port": 3000,
        "health_check": "/",
        "dockerfile": """FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
"""
    },
    "FastAPI": {
        "build_command": "pip install -r requirements.txt",
        "start_command": "uvicorn main:app --host 0.0.0.0 --port 8000",
        "port": 8000,
        "health_check": "/health",
        "dockerfile": """FROM python:3.11-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
"""
    },
    "Django": {
        "build_command": "pip install -r requirements.txt",
        "start_command": "python manage.py runserver 0.0.0.0:8000",
        "port": 8000,
        "health_check": "/",
        "dockerfile": """FROM python:3.11-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]
"""
    },
    "Python": {
        "build_command": "pip install -r requirements.txt",
        "start_command": "python main.py",
        "port": 5000,
        "health_check": "/",
        "dockerfile": """FROM python:3.11-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 5000
CMD ["python", "main.py"]
"""
    },
    "Spring Boot (Maven)": {
        "build_command": "./mvnw clean package -DskipTests",
        "start_command": "java -jar target/*.jar",
        "port": 8080,
        "health_check": "/actuator/health",
        "dockerfile": """FROM eclipse-temurin:17-jdk-alpine AS builder
WORKDIR /app
COPY . .
RUN chmod +x ./mvnw || true
RUN if [ -f ./mvnw ]; then ./mvnw clean package -DskipTests; else apk add maven && mvn clean package -DskipTests; fi

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=builder /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
"""
    },
    "Spring Boot (Gradle)": {
        "build_command": "./gradlew bootJar",
        "start_command": "java -jar build/libs/*.jar",
        "port": 8080,
        "health_check": "/actuator/health",
        "dockerfile": """FROM eclipse-temurin:17-jdk-alpine AS builder
WORKDIR /app
COPY . .
RUN chmod +x ./gradlew || true
RUN ./gradlew bootJar --no-daemon

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=builder /app/build/libs/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
"""
    }
}

class ProjectService:
    @staticmethod
    async def analyze_repository(token: str, owner: str, repo: str, branch: str = "main") -> Dict[str, Any]:
        contents = await GitHubService.get_repo_contents(token, owner, repo, "", branch)
        filenames = {item["name"].lower(): item["name"] for item in contents if "name" in item}
        
        has_dockerfile = "dockerfile" in filenames
        dockerfile_content = None
        if has_dockerfile:
            dockerfile_content = await GitHubService.get_file_content(token, owner, repo, filenames["dockerfile"], branch)

        # 1. Check for React + Vite
        if "vite.config.js" in filenames or "vite.config.ts" in filenames:
            template = FRAMEWORK_TEMPLATES["React + Vite"]
            return {
                "detected_framework": "React + Vite",
                "confidence": 0.95,
                "build_command": template["build_command"],
                "start_command": template["start_command"],
                "suggested_port": template["port"],
                "health_check_path": template["health_check"],
                "has_dockerfile": has_dockerfile,
                "dockerfile_content": dockerfile_content or template["dockerfile"]
            }

        # 2. Check for package.json (Node.js or React)
        if "package.json" in filenames:
            pkg_json_str = await GitHubService.get_file_content(token, owner, repo, filenames["package.json"], branch)
            if pkg_json_str:
                try:
                    pkg = json.loads(pkg_json_str)
                    deps = {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}
                    if "react" in deps and ("vite" in deps or "react-scripts" in deps):
                        template = FRAMEWORK_TEMPLATES["React + Vite"]
                        return {
                            "detected_framework": "React + Vite",
                            "confidence": 0.90,
                            "build_command": template["build_command"],
                            "start_command": template["start_command"],
                            "suggested_port": template["port"],
                            "health_check_path": template["health_check"],
                            "has_dockerfile": has_dockerfile,
                            "dockerfile_content": dockerfile_content or template["dockerfile"]
                        }
                except Exception:
                    pass
            template = FRAMEWORK_TEMPLATES["Node.js"]
            return {
                "detected_framework": "Node.js",
                "confidence": 0.85,
                "build_command": template["build_command"],
                "start_command": template["start_command"],
                "suggested_port": template["port"],
                "health_check_path": template["health_check"],
                "has_dockerfile": has_dockerfile,
                "dockerfile_content": dockerfile_content or template["dockerfile"]
            }

        # 3. Check for Python/Django/FastAPI
        if "manage.py" in filenames:
            template = FRAMEWORK_TEMPLATES["Django"]
            return {
                "detected_framework": "Django",
                "confidence": 0.95,
                "build_command": template["build_command"],
                "start_command": template["start_command"],
                "suggested_port": template["port"],
                "health_check_path": template["health_check"],
                "has_dockerfile": has_dockerfile,
                "dockerfile_content": dockerfile_content or template["dockerfile"]
            }

        if "requirements.txt" in filenames or "pyproject.toml" in filenames:
            req_str = ""
            if "requirements.txt" in filenames:
                req_str = await GitHubService.get_file_content(token, owner, repo, filenames["requirements.txt"], branch) or ""
            
            if "fastapi" in req_str.lower():
                template = FRAMEWORK_TEMPLATES["FastAPI"]
                return {
                    "detected_framework": "FastAPI",
                    "confidence": 0.95,
                    "build_command": template["build_command"],
                    "start_command": template["start_command"],
                    "suggested_port": template["port"],
                    "health_check_path": template["health_check"],
                    "has_dockerfile": has_dockerfile,
                    "dockerfile_content": dockerfile_content or template["dockerfile"]
                }
            elif "django" in req_str.lower():
                template = FRAMEWORK_TEMPLATES["Django"]
                return {
                    "detected_framework": "Django",
                    "confidence": 0.90,
                    "build_command": template["build_command"],
                    "start_command": template["start_command"],
                    "suggested_port": template["port"],
                    "health_check_path": template["health_check"],
                    "has_dockerfile": has_dockerfile,
                    "dockerfile_content": dockerfile_content or template["dockerfile"]
                }
            else:
                template = FRAMEWORK_TEMPLATES["Python"]
                return {
                    "detected_framework": "Python",
                    "confidence": 0.80,
                    "build_command": template["build_command"],
                    "start_command": template["start_command"],
                    "suggested_port": template["port"],
                    "health_check_path": template["health_check"],
                    "has_dockerfile": has_dockerfile,
                    "dockerfile_content": dockerfile_content or template["dockerfile"]
                }

        # 4. Check for Spring Boot
        if "pom.xml" in filenames:
            template = FRAMEWORK_TEMPLATES["Spring Boot (Maven)"]
            return {
                "detected_framework": "Spring Boot (Maven)",
                "confidence": 0.90,
                "build_command": template["build_command"],
                "start_command": template["start_command"],
                "suggested_port": template["port"],
                "health_check_path": template["health_check"],
                "has_dockerfile": has_dockerfile,
                "dockerfile_content": dockerfile_content or template["dockerfile"]
            }

        if "build.gradle" in filenames or "build.gradle.kts" in filenames:
            template = FRAMEWORK_TEMPLATES["Spring Boot (Gradle)"]
            return {
                "detected_framework": "Spring Boot (Gradle)",
                "confidence": 0.90,
                "build_command": template["build_command"],
                "start_command": template["start_command"],
                "suggested_port": template["port"],
                "health_check_path": template["health_check"],
                "has_dockerfile": has_dockerfile,
                "dockerfile_content": dockerfile_content or template["dockerfile"]
            }

        # Fallback to Node.js
        template = FRAMEWORK_TEMPLATES["Node.js"]
        return {
            "detected_framework": "Node.js",
            "confidence": 0.50,
            "build_command": template["build_command"],
            "start_command": template["start_command"],
            "suggested_port": template["port"],
            "health_check_path": template["health_check"],
            "has_dockerfile": has_dockerfile,
            "dockerfile_content": dockerfile_content or template["dockerfile"]
        }

    @staticmethod
    def generate_github_workflow(repo_owner: str, repo_name: str, branch: str, project_id: str, backend_url: str) -> str:
        return f"""name: NexDeploy CI/CD

on:
  push:
    branches: [ "{branch}" ]
  workflow_dispatch:

permissions:
  contents: read
  packages: write

jobs:
  build-and-publish:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to GitHub Container Registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{{{ github.actor }}}}
          password: ${{{{ secrets.GITHUB_TOKEN }}}}

      - name: Build Docker Image for Scanning
        uses: docker/build-push-action@v5
        with:
          context: .
          load: true
          tags: ghcr.io/${{{{ github.repository_owner }}}}/{repo_name.lower()}:${{{{ github.sha }}}}

      - name: Scan Image with Trivy
        id: trivy_policy
        uses: aquasecurity/trivy-action@v0.36.0
        with:
          image-ref: ghcr.io/${{{{ github.repository_owner }}}}/{repo_name.lower()}:${{{{ github.sha }}}}
          format: 'table'
          ignore-unfixed: true
          severity: 'CRITICAL'
          exit-code: '1'

      - name: Push Verified Docker Image
        if: success()
        uses: docker/build-push-action@v5
        with:
          context: .
          push: true
          tags: ghcr.io/${{{{ github.repository_owner }}}}/{repo_name.lower()}:${{{{ github.sha }}}},ghcr.io/${{{{ github.repository_owner }}}}/{repo_name.lower()}:latest

      - name: Notify NexDeploy (Success)
        if: success()
        run: |
          curl -X POST "{backend_url}/api/ci/deployment-ready" \\
            -H "Content-Type: application/json" \\
            -d '{{"project_id": "{project_id}", "commit_hash": "'"${{{{ github.sha }}}}"'", "docker_image": "ghcr.io/${{{{ github.repository_owner }}}}/{repo_name.lower()}:${{{{ github.sha }}}}"}}'

      - name: Notify NexDeploy (Failure)
        if: failure()
        run: |
          curl -X POST "{backend_url}/api/ci/deployment-failed" \\
            -H "Content-Type: application/json" \\
            -d '{{"project_id": "{project_id}", "commit_hash": "'"${{{{ github.sha }}}}"'", "error_message": "Build or test step failed in GitHub Actions"}}'
"""
