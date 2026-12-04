# HarvestLink DevOps Project Report

## Student information

- **Student name:** CANIRINYANA Diane
- **Registration number:** 26RP01810
- **Examination title:** DevOps Continuous Assessment Test 1 (CAT 1)
- **Submission date:** 04 December 2026
- **GitHub profile/repositories page:** https://github.com/canirinyanadianee?tab=repositories
- **Project repository URL:** https://github.com/canirinyanadianee/HarvestLink (public repository created; the project source had not appeared in it at my final verification)
- **Docker Hub profile:** https://hub.docker.com/u/canirinyana
- **Docker account settings URL provided:** https://app.docker.com/accounts/canirinyana/settings/account-information (requires account access; not a public image URL)
- **Docker image URL:** Not published; the local image is `harvestlink:local`. The supplied Docker URL is an account-settings page, not a public image repository.

> **Submission check:** I applied registration number 26RP01810 and confirmed the examination title as DevOps Continuous Assessment Test 1 (CAT 1). I included the supplied terminal, GitHub profile, and public HarvestLink repository screenshots as numbered evidence. The project repository URL is available, but GitHub still reported it empty and no remote branch was visible when I checked; my push was rejected because the available GitHub credential was invalid. I still need to publish the project commits before submission. The supplied Docker URL is a private settings page, and no HarvestLink image is published.

## Executive summary

I designed, implemented, and tested **HarvestLink**, a fictional internal service for a small urban-farming cooperative. It publishes only a synthetic daily produce-capacity aggregate, with separate health and readiness endpoints. I selected a dependency-free Node.js HTTP service, a hardened Docker Compose deployment, and Kubernetes manifests for a two-replica workload.

I verified the work in this WSL2 Ubuntu environment. I configured an unprivileged Linux service identity inside the image, managed a temporary host user-level systemd unit, assigned a stable Compose bridge address, and deployed to a real one-node Kind cluster. Three automated tests passed; the container and both Kubernetes replicas became healthy; the Kubernetes API returned HTTP 200; and scaling from two to three replicas and back succeeded. A 20-request smoke measurement observed a 1.015 ms mean response time in this local run; this is an observation, not a capacity benchmark.

I have included command outputs and configuration excerpts in the report and saved fuller text captures in `evidence/`. The supplied terminal screenshot shows the requested `canirinyana@Diane:~$` prompt, the `whoami` command, and its output; I include it with my actual PTY transcript in the Linux evidence. I also include screenshots of the supplied GitHub profile and the new public HarvestLink repository. Although the project URL now exists and is public, GitHub showed an empty repository when I checked, so the commits still need to be pushed.

## Scenario description

Northbank Urban Growers is a fictional cooperative of 18 neighbourhood farms. Coordinators currently combine daily harvest capacity using chat messages and spreadsheets. That manual process delays pickup planning and makes it difficult to spot available capacity across farms. HarvestLink is a small internal API that publishes one synthetic, non-identifying cooperative-level capacity figure. It does not collect farm-worker identities, credentials, or personal data.

The service is intentionally read-only and stateless. Its objectives are to provide a repeatable deployment, expose health/readiness checks, keep the application process non-root, centralize non-secret runtime settings, and demonstrate replica scaling and service availability.

## Project planning and design

### Requirements and acceptance criteria

| Requirement | Design decision | Acceptance evidence |
| --- | --- | --- |
| Linux users, groups, files, permissions, service | Create `fieldrelay` UID/GID 10001 in the application image; use a user systemd unit for the host service exercise | `id`, `getent`, `stat`, and `systemctl` output |
| Network and addressing | Keep the WSL host network managed; use explicit local bridge and cluster ranges; bind host access to loopback | `ip`, `ss`, Docker network, and HTTP output |
| Git practices | Local `main`, feature branch, no-fast-forward merge, implementation commit history | `git log --oneline --graph --all` |
| Container deployment | Dockerfile plus Compose hardening and health check | Image, container identity, health, and API responses |
| Kubernetes | ConfigMap, two-replica Deployment, probes, resource bounds, NodePort | Rollout, pod/service status, HTTP response, scale cycle |
| Validation | Built-in Node test runner, endpoint smoke tests, 20-request timing sample | Three passing tests and recorded command outputs |

### Infrastructure requirements

- Linux host with systemd user services, `iproute2`, `curl`, Git, Node.js 24, and Docker-compatible CLI/runtime.
- Kind and `kubectl` for the local Kubernetes demonstration.
- Local image storage for both the Compose runtime and Kind node.
- No database, credentials, external service, or personal data is required for this synthetic prototype.

### Architecture diagram

```text
Cooperative coordinator
        |
        | HTTP, host loopback only
        v
Compose 127.0.0.1:8080
        |
        | bridge 10.77.0.0/24
        v
HarvestLink container 10.77.0.10
hostname harvestlink; UID/GID 10001

Host 127.0.0.1:8082
        |
        v
Kind node 10.90.0.2:30080
        |
        v
Service 10.96.28.22:80
        |
        +----> Pod 10.244.0.5:8080
        +----> Pod 10.244.0.6:8080
```

### Network plan

| Segment or listener | Address | Purpose |
| --- | --- | --- |
| WSL host `eth0` | DHCP `172.24.165.249/20` during my run | Environment-managed host connectivity; I did not change it |
| Compose bridge `harvestlink-net` | `10.77.0.0/24`, gateway `10.77.0.1` | Isolated local application network |
| Compose application | `10.77.0.10`, hostname `harvestlink` | Stable demo container endpoint |
| Kind Podman bridge | `10.90.0.0/24`, gateway `10.90.0.1` | Local single-node cluster transport |
| Kubernetes pods | `10.244.0.0/16` | Cluster-internal workload addresses |
| Kubernetes Services | `10.96.0.0/12` | Stable in-cluster service addresses |
| Kubernetes application | NodePort `30080`, mapped to `127.0.0.1:8082` | Loopback-only test access |
| User-level systemd demo | `127.0.0.1:18081` | Local service-management check |

I kept the host address and hostname unchanged because WSL manages the host interface. Host-accessible application ports are bound to loopback. The Kind network uses a dedicated DNS-disabled Podman bridge because the default rootful network's DNS address conflicted with an existing resolver in this environment.

### Technology selection and justification

- **Node.js 24 built-in HTTP module:** small, dependency-free read-only API with a built-in test runner.
- **Git:** local commit history and an explicit feature branch/merge make the implementation traceable. The supplied GitHub URL is an account/repositories listing; it does not identify a HarvestLink project repository.
- **Dockerfile and Compose:** repeatable image creation, stable bridge address, localhost-only port publishing, a read-only root filesystem, a non-root identity, dropped capabilities, and resource limits.
- **Kubernetes and Kustomize:** declarative ConfigMap, Deployment, Service, health probes, replica scaling, and explicit CPU/memory constraints.
- **Kind:** a disposable local Kubernetes cluster to verify actual API objects and pod behavior without claiming a production cloud deployment.

## Linux administration implementation

### Objective

I applied least privilege to the service process and demonstrated user/group, file ownership, permissions, and service management without creating persistent system accounts on the WSL host.

### Activities performed

I created the `fieldrelay` system account and group with UID/GID 10001 while building the image. I assigned `/app/src` and the server file to that account, set directory mode `0550` and file mode `0440`, and ran the service as `10001:10001`. On the host, I installed a temporary user-level systemd unit with a localhost-only listener, `NoNewPrivileges`, `ProtectSystem=strict`, `ProtectHome=read-only`, and `PrivateTmp`. I restarted and inspected it, then removed the temporary unit after evidence capture.

The relevant Dockerfile commands were:

```dockerfile
RUN groupadd --system --gid 10001 fieldrelay \
    && useradd --system --uid 10001 --gid fieldrelay \
       --home-dir /nonexistent --shell /usr/sbin/nologin fieldrelay \
    && install -d --owner=10001 --group=10001 --mode=0550 /app/src

COPY --chown=10001:10001 src/server.js ./src/server.js
RUN chmod 0440 /app/src/server.js
USER 10001:10001
```

### Evidence

**Evidence L1 - host identity and systemd service output**

```text
canirinyana@Diane:~$ whoami
canirinyana
canirinyana@Diane:~$ hostname
Diane

canirinyana@Diane:~/harvestlink-devops$ systemctl --user status harvestlink.service
Loaded: loaded (.../systemd/user/harvestlink.service; enabled)
Active: active (running)
HarvestLink listening on 127.0.0.1:18081

canirinyana@Diane:~/harvestlink-devops$ ss -ltn | grep :18081
LISTEN ... 127.0.0.1:18081

canirinyana@Diane:~/harvestlink-devops$ curl -i http://127.0.0.1:18081/healthz
HTTP/1.1 200 OK
{"status":"healthy","service":"HarvestLink"}
```

The PTY transcript records this username/hostname prompt with `whoami`, `hostname`, automated test output, and container smoke checks; Git history is captured separately in `evidence/git.txt`.

![Screenshot 1. User-supplied terminal screenshot showing the canirinyana@Diane prompt, whoami command, and canirinyana output.](../evidence/screenshots/01-terminal-identity.png)

**Evidence L2 - account, group, file ownership, and permissions**

```text
canirinyana@Diane:~/harvestlink-devops$ docker exec harvestlink id
uid=10001(fieldrelay) gid=10001(fieldrelay) groups=10001(fieldrelay)

canirinyana@Diane:~/harvestlink-devops$ docker exec harvestlink getent passwd fieldrelay
fieldrelay:x:10001:10001::/nonexistent:/usr/sbin/nologin

canirinyana@Diane:~/harvestlink-devops$ docker exec harvestlink getent group fieldrelay
fieldrelay:x:10001:

canirinyana@Diane:~/harvestlink-devops$ docker exec harvestlink stat -c '%U:%G %a %n' /app/src /app/src/server.js
fieldrelay:fieldrelay 550 /app/src
fieldrelay:fieldrelay 440 /app/src/server.js
```

The systemd unit is created by `scripts/install-user-service.sh`; its security-related settings are:

```ini
Environment=PORT=18081
Environment=HOST=127.0.0.1
Environment="COOPERATIVE_NAME=Northbank Urban Growers"
ExecStart=<resolved node binary> <project path>/src/server.js
Restart=on-failure
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=read-only
PrivateTmp=true
```

### Results obtained

The service account had no login shell or home directory. Application files were owned by the service identity and not writable by it. The user-level systemd service reached `active (running)` and returned HTTP 200 from its health endpoint. I did not alter host users, groups, system-wide service configuration, firewall rules, or static host addressing.

### Verification performed

I verified the host identity was visible as `canirinyana@Diane`, checked the service state and bound address with `systemctl` and `ss`, queried the endpoint with `curl`, and checked the image account/group and permissions with `id`, `getent`, and `stat`. Captures are in `evidence/linux-and-service.txt` and `evidence/terminal-session.txt`.

## Networking implementation

### Objective

I planned non-overlapping local address ranges, preserved the WSL-managed host configuration, configured stable container addressing, and proved connectivity and listening ports.

### Activities performed

I inspected host interfaces and routes, configured the Compose bridge as `10.77.0.0/24` with the app pinned to `10.77.0.10`, and set the container hostname to `harvestlink`. For Kubernetes I used a Kind bridge at `10.90.0.0/24`, observed pod addresses in `10.244.0.0/16`, and exposed the Service only through a loopback-bound host mapping to NodePort `30080`. I also used a loopback-only systemd listener on port 18081.

### Evidence

**Evidence N1 - host identity, addressing, and ports**

```text
Identity: canirinyana@Diane

eth0 UP 172.24.165.249/20
default via 172.24.160.1 dev eth0
10.90.0.0/24 dev podman2 src 10.90.0.1

LISTEN 127.0.0.1:8082
LISTEN 127.0.0.1:8080
LISTEN 127.0.0.1:18081
```

**Evidence N2 - deployed addresses and connectivity**

```text
Compose: subnet=10.77.0.0/24 gateway=10.77.0.1
Container: hostname=harvestlink ip=10.77.0.10
Kind node: 10.90.0.2
Service: NodePort 30080, ClusterIP 10.96.28.22
Pods: 10.244.0.5 and 10.244.0.6

canirinyana@Diane:~/harvestlink-devops$ curl -fsS http://127.0.0.1:8082/api/v1/summary
{"cooperative":"Northbank Urban Growers","availableCapacityKg":800,
 "unit":"kg","dataClass":"synthetic-demo"}
HTTP 200
```

The actual network commands and outputs are saved in `evidence/network.txt`; final workload and connectivity output is in `evidence/kubernetes-final.txt`.

### Results obtained

The Compose app used the configured stable address and hostname. The host HTTP listeners were on loopback. Kubernetes assigned the expected node, pod, and service addresses, and its localhost NodePort returned the configured synthetic summary. I avoided changing the WSL DHCP address because that interface is managed by the host environment.

### Verification performed

I used `ip -brief address`, `ip route`, `ss -ltn`, `docker network inspect`, `docker inspect`, `kubectl get nodes,pods,services -o wide`, and `curl`. The HTTP request completed successfully with status 200.

## Version control implementation

### Objective

I used Git to create an auditable local project history, separate Kubernetes work on a feature branch, and merge that work into `main`.

### Activities performed

I initialized a dedicated repository at `/home/canirinyana/harvestlink-devops`, committed the API and local runtime, created `feature/kubernetes-orchestration`, committed the Kubernetes manifests and design, and merged the branch with a no-fast-forward merge. Each commit includes the required Copilot co-author trailer. I added the new public GitHub repository as `origin` and attempted to push `main`, but GitHub rejected the available credential. The repository exists, but it remained empty at verification.

### Evidence

**Evidence G1 - `git log --oneline --graph --all`**

```text
canirinyana@Diane:~/harvestlink-devops$ git log --oneline --graph --all
* e0614f2 docs: embed supplied terminal evidence screenshots
* 8eab60f docs: confirm CAT1 title in final report
* 8a1532e docs: finalize 26RP01810 CAT1 submission
*   aaf3d14 Merge final verification update
|\
| * 1651eec docs: record cleanup and final validation
|/
*   1bada79 Merge report and evidence feature
|\
| * 02f829e docs: add evidence-led DevOps report
|/
*   9df978e Merge Kubernetes deployment feature
```

**Evidence G2 - branches and remote**

```text
feature/final-verification       1651eec docs: record cleanup and final validation
feature/report-and-evidence      02f829e docs: add evidence-led DevOps report
feature/kubernetes-orchestration 225eb14 feat: add hardened Kubernetes deployment
main                             e0614f2 docs: embed supplied terminal evidence screenshots

canirinyana@Diane:~/harvestlink-devops$ git remote -v
origin  https://github.com/canirinyanadianee/HarvestLink.git (fetch)
origin  https://github.com/canirinyanadianee/HarvestLink.git (push)

canirinyana@Diane:~/harvestlink-devops$ git push -u origin main
remote: Invalid username or token. Password authentication is not supported for Git operations.
fatal: Authentication failed for 'https://github.com/canirinyanaadianee/HarvestLink.git/'
```

![Screenshot 2. User-supplied GitHub profile and repositories page. It confirms the supplied account URL but shows no HarvestLink project repository.](../evidence/screenshots/02-github-profile.png)

![Screenshot 3. User-supplied GitHub page for the public HarvestLink repository, showing its URL and empty-repository Quick setup panel.](../evidence/screenshots/03-github-empty-repository.png)

### Results obtained

The local history records the implementation, feature branch, and merge. Screenshot 3 confirms that `https://github.com/canirinyanadianee/HarvestLink` exists and is public. At my final verification, `git ls-remote --heads origin` returned no branch references and the GitHub API reported that the repository was empty. The upload is therefore incomplete even though the public project URL is now available.

### Verification performed

I inspected the complete branch graph with `git log --oneline --graph --all`, listed branches with `git branch -vv`, checked the configured `origin`, and tried `git push -u origin main`. I also checked remote branch references and GitHub's repository contents; the remote was still empty after the authentication failure. The captured implementation history is in `evidence/git.txt`.

## Containerization implementation

### Objective

I built and ran a reproducible, least-privilege container image and verified its health, identity, network attachment, filesystem permissions, and API responses.

### Activities performed

I wrote a `node:24-slim` Dockerfile with an explicit service account, read-only application files, a health check, and no package installation. Compose builds and runs the image with a stable hostname/address, loopback-only port publishing, a read-only root filesystem, a 128 MiB memory limit, a 0.5 CPU limit, all capabilities dropped, and a no-new-privileges setting.

Relevant Compose configuration:

```yaml
hostname: harvestlink
read_only: true
user: "10001:10001"
mem_limit: 128m
cpus: 0.50
cap_drop:
  - ALL
security_opt:
  - no-new-privileges:true
ports:
  - "127.0.0.1:8080:8080"
networks:
  harvestlink:
    ipv4_address: 10.77.0.10
```

### Evidence

**Evidence C1 - build/deployment, image identity, and runtime state**

```text
canirinyana@Diane:~/harvestlink-devops$ docker compose ps
NAME         IMAGE                         STATUS
harvestlink  harvestlink:local             Up; 127.0.0.1:8080->8080/tcp

hostname=harvestlink user=10001:10001 ip=10.77.0.10
read_only=true memory=134217728 nano_cpus=500000000 health=healthy
CapEff: 0000000000000000
CapBnd: 0000000000000000
```

**Evidence C2 - direct endpoint checks**

```text
canirinyana@Diane:~/harvestlink-devops$ ./scripts/smoke-test.sh
{"status":"healthy","service":"HarvestLink"}
{"status":"ready"}
{"cooperative":"Northbank Urban Growers","availableCapacityKg":800,
 "unit":"kg","dataClass":"synthetic-demo"}
```

The full Dockerfile, Compose file, and captured inspect output are included in the repository and `evidence/container-final.txt`.

### Results obtained

The image built successfully and the container became healthy. The service ran as UID/GID 10001, used the pinned address, had a read-only root filesystem and zero effective/bounding capabilities, and returned valid JSON responses. The Docker-compatible CLI is backed by the local Podman service in this WSL environment; I verified the actual runtime settings rather than relying only on YAML.

### Verification performed

I ran `docker compose config`, `docker compose up -d --build`, `docker compose ps`, `docker inspect`, `docker exec ... id`, `getent`, `stat`, and `scripts/smoke-test.sh`. I checked the health endpoint, readiness endpoint, and summary response.

## Kubernetes orchestration implementation

### Objective

I deployed HarvestLink to a real local Kubernetes cluster with centralized configuration, health probes, resource limits, a Service, and verified replica scaling.

### Activities performed

I created a one-node Kind cluster, loaded the image into the node's containerd image store, applied the Kustomize resources, waited for the rollout, exposed a loopback-only mapped NodePort, scaled from two to three replicas, and restored two replicas. The Deployment disables service-account token automount, runs as UID/GID 10001, uses the RuntimeDefault seccomp profile, drops all capabilities, and mounts a read-only root filesystem.

Deployment configuration excerpt:

```yaml
spec:
  replicas: 2
  template:
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        runAsGroup: 10001
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: api
          image: harvestlink:local
          envFrom:
            - configMapRef:
                name: harvestlink-config
          readinessProbe:
            httpGet:
              path: /readyz
              port: http
          livenessProbe:
            httpGet:
              path: /healthz
              port: http
          resources:
            requests:
              cpu: 50m
              memory: 32Mi
            limits:
              cpu: 250m
              memory: 96Mi
```

Service configuration excerpt:

```yaml
spec:
  type: NodePort
  ports:
    - name: http
      port: 80
      targetPort: http
      nodePort: 30080
```

### Evidence

**Evidence K1 - rollout and service**

```text
deployment "harvestlink" successfully rolled out
NAME        READY   UP-TO-DATE   AVAILABLE
harvestlink 2/2     2            2

NAME        TYPE      CLUSTER-IP    PORT(S)
harvestlink NodePort  10.96.28.22   80:30080/TCP

NAME                              READY   STATUS   RESTARTS   IP
harvestlink-d7b94d8b7-blzlz       1/1     Running  0          10.244.0.6
harvestlink-d7b94d8b7-tpnkd       1/1     Running  0          10.244.0.5
```

**Evidence K2 - scaling**

```text
canirinyana@Diane:~/harvestlink-devops$ kubectl scale deployment/harvestlink --replicas=3
deployment.apps/harvestlink scaled
deployment "harvestlink" successfully rolled out
harvestlink 3/3 3 3

canirinyana@Diane:~/harvestlink-devops$ kubectl scale deployment/harvestlink --replicas=2
deployment.apps/harvestlink scaled
deployment "harvestlink" successfully rolled out
harvestlink 2/2 2 2
```

**Evidence K3 - live Service response**

```text
canirinyana@Diane:~/harvestlink-devops$ curl -fsS -w '\nHTTP %{http_code}; total=%{time_total}s\n' \
    http://127.0.0.1:8082/api/v1/summary
{"cooperative":"Northbank Urban Growers","availableCapacityKg":800,
 "unit":"kg","dataClass":"synthetic-demo"}
HTTP 200
```

### Results obtained

The Kind control plane reached Ready, the Deployment rollout succeeded, both pods were Running with zero restarts, the Service had ClusterIP `10.96.28.22` and NodePort `30080`, and scaling up and down completed successfully. The final state was two ready replicas.

### Verification performed

I used `kubectl cluster-info`, `kubectl get nodes,pods,services -o wide`, `kubectl rollout status`, `kubectl scale`, `kubectl wait`, and `curl`. I rendered the manifests with `kubectl kustomize`. The full rollout and scaling transcript is in `evidence/kubernetes.txt`; final state is in `evidence/kubernetes-final.txt`.

## Testing and validation

### Objective

I validated API behavior, deployment health, Service availability, scale behavior, and a small local response-time sample without treating the sample as a production benchmark.

### Activities performed

I ran the built-in Node test suite, tested all successful endpoints, checked explicit 404 and 405 behavior, ran the smoke script against Compose, queried the Kubernetes NodePort, inspected health/restart state, and measured 20 sequential summary requests.

### Evidence

**Evidence T1 - automated tests**

```text
canirinyana@Diane:~/harvestlink-devops$ node --test
tests 3
pass 3
fail 0
```

The tests cover health/readiness responses, the synthetic aggregate, and explicit handling of unsupported methods and paths.

**Evidence T2 - service availability and performance observation**

```text
canirinyana@Diane:~/harvestlink-devops$ curl http://127.0.0.1:8082/api/v1/summary
HTTP 200; total=0.000811s

canirinyana@Diane:~/harvestlink-devops$ REQUESTS=20 BASE_URL=http://127.0.0.1:8082 ./scripts/perf-smoke.sh
requests=20 min_ms=0.766 mean_ms=1.015 max_ms=1.427
```

These are local observations from one run and do not establish throughput or production latency.

### Results obtained

All three tests passed. Compose and Kubernetes health checks succeeded. The Kubernetes endpoint returned HTTP 200 with the expected JSON shape, both final pods were Ready, and no pod restarts were observed. The short response-time sample completed successfully.

### Verification performed

I reran `node --test`, checked Compose health and systemd state, inspected Kubernetes deployment/pod/service status, and sent HTTP requests through both local access paths. Test, network, container, and cluster output captures are saved under `evidence/`.

## Challenges encountered and solutions applied

1. **No Kubernetes context was configured initially.** `kubectl` could not connect to `localhost:8080`. I installed the Kind CLI in `/tmp` and created a real local cluster rather than presenting rendered YAML as a deployment.
2. **Rootless Kind could not use required cgroup controllers in WSL.** I tried the rootful Podman provider. Its default network then failed because the Podman DNS address conflicted with a resolver. I created a dedicated DNS-disabled bridge at `10.90.0.0/24`; Kind reached Ready on that network.
3. **The rootless local image was not visible to rootful Kind's image loader.** The `kind load docker-image` command could not find the image in the rootful store. I exported the image with `docker save` and imported it directly into the Kind node's containerd namespace with `ctr`, then verified that Kubernetes started the pods.
4. **A systemd environment value contained spaces.** The initial generated unit split the cooperative name into invalid assignments. I quoted the complete `Environment` assignment, regenerated the unit, restarted it, and verified the expected service state and loopback listener.
5. **The Docker CLI uses a Podman-compatible engine here.** I used Compose, then inspected the live container's user, capabilities, filesystem mode, address, limits, and health to validate runtime behavior rather than assuming Docker Engine semantics.
6. **Evidence and publication limitations remain.** I included the supplied terminal screenshot and PTY transcript, plus screenshots of the GitHub profile and public HarvestLink repository. I configured `origin`, but the attempted push failed with an invalid-credential error and the public repository remained empty when verified. The Docker link is account settings rather than an image repository. I have reported these limits rather than claiming the code was published.

## Reflection and lessons learned

I learned to distinguish manifest validation from a working cluster deployment, and rootless from rootful container image stores. Local network ranges and explicit host-loopback binding made the demo reproducible while avoiding changes to the WSL-managed host address. Runtime inspection was important because Compose configuration alone did not prove the actual capabilities, identity, or health state.

For production, I would add authenticated access, TLS termination, a persistent data source, signed/pinned image digests, multi-node scheduling, NetworkPolicy enforcement, observability/alerts, and a CI pipeline. The current service intentionally returns fixed synthetic data and is a deployment exercise, not a production farm-management system. Before submission I must authenticate Git in this environment and push the project commits to the public repository.

## Conclusion

I implemented and exercised HarvestLink end to end: source and tests, Linux service identity and systemd management, local network planning, Git branching and merge, hardened container deployment, and a live Kubernetes rollout with scaling and HTTP verification. The local tests and runtime checks passed. After recording evidence, I stopped the temporary systemd service, Compose container, and Kind cluster so the shared host would not be left running demo workloads; the source and reproducible deployment files remain. The public project URL is included, but the academic submission is **not ready to upload** until the project commits are present in that repository.
