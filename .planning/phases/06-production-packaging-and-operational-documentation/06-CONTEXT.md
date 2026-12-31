# Phase 6 Context: Production Packaging & Operational Documentation

**Phase Goal:** Package the independent Judge service with production-grade container orchestration (`Dockerfile`, `docker-compose.yml`), complete environment variable documentation, and comprehensive operational and security guides (`README.md`, `DEPLOYMENT.md`, `SECURITY.md`).

## Input Documents
- [PROJECT.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/PROJECT.md)
- [REQUIREMENTS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/REQUIREMENTS.md)
- [ROADMAP.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/ROADMAP.md)
- [SPECIFICATION.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/SPECIFICATION.md)
- [THREAT_MODEL.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/.planning/phases/01-discovery-and-specification-alignment/THREAT_MODEL.md)
- [JUDGE_SERVICE_AGENT_INSTRUCTIONS.md](file:///c:/Users/khasi/Desktop/CODING/webdev/10_Leetcode/JUDGE_SERVICE_AGENT_INSTRUCTIONS.md)

## Decisions
- **D-01 (Dual Container Architecture):**
  - Container 1 (`judge-api`): Lightweight Node.js 20 LTS runtime serving the Express API on port 5055 with Docker CLI installed and `/var/run/docker.sock` mounted to orchestrate sandbox containers.
  - Container 2 (`judge-sandbox`): Pinned Debian Bookworm base image with C++17 (`g++`), OpenJDK 17 LTS, Python 3, and Node.js runtimes under unprivileged user `judgeuser` (UID 10001).
- **D-02 (Production & Local Docker Compose):**
  - Provide `docker-compose.yml` allowing single-command startup of the Judge service (`docker compose up --build`).
  - Pre-builds or mounts the sandbox image so cold starts don't delay execution requests.
  - Exposes port 5055 to localhost or backend bridge network while blocking direct WAN exposure.
- **D-03 (Low-Cost / Free-Tier VM Deployment Architecture):**
  - Document deployment topology for $4-$6/mo or free-tier Linux instances (e.g. AWS EC2 t4g.small / lightsail, Oracle Cloud Free Tier ARM64/x86_64, DigitalOcean Droplet).
  - Reverse proxy with TLS encryption (Nginx / Caddy) protecting ingress.
  - Strict host firewall (`ufw` / security group) allowing only HTTP/HTTPS (80/443) and SSH (22), strictly sequestering port 5055 behind private loopback or internal Docker network.
- **D-04 (Zero Host Execution Invariant Documentation):**
  - Document the security boundaries (`--network none`, `--cap-drop=ALL`, `--security-opt no-new-privileges`, memory/CPU/PID quotas, ephemeral tmpfs, and process tree timeouts).
  - Define clear API key rotation procedures with zero service disruption.

## Scope Fences
- Phase 6 delivers the production orchestration configuration and complete documentation suites (`Dockerfile`, `docker-compose.yml`, `Judge/README.md`, `Judge/DEPLOYMENT.md`, `Judge/SECURITY.md`).
- Automated security regression testing and end-to-end verification will be performed in Phase 7.
