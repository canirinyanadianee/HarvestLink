# HarvestLink design notes

## Scenario and objectives

Northbank Urban Growers is a fictional cooperative of 18 neighbourhood farms. Coordinators currently combine daily harvest capacity from chat messages and spreadsheets, making pickup planning slow and inconsistent. HarvestLink is a small internal API that publishes one synthetic, non-identifying aggregate (`availableCapacityKg`) and provides health and readiness endpoints for an automated deployment.

The 24-hour project objectives are to provide a reproducible Linux service, version the source and deployment configuration, containerize it with a restricted runtime identity, deploy it with Kubernetes probes and resource bounds, and verify its endpoints and scaling. Acceptance is two healthy replicas, successful health/readiness/summary responses, a passing automated test suite, and demonstrated scale-out and scale-in.

## Architecture

```text
Cooperative coordinator
        |
        | HTTP on host loopback
        v
Docker Compose 127.0.0.1:8080
        |
        | bridge 10.77.0.0/24
        v
HarvestLink container 10.77.0.10
UID/GID 10001, read-only root filesystem

Local Kind cluster
127.0.0.1:8082 -> node 10.90.0.2:30080
                         |
                         v
                 Service 10.96.0.0/12
                         |
                         v
             Pods 10.244.0.0/16 (2 replicas)
```

## Network plan

| Segment or endpoint | Addressing | Purpose |
| --- | --- | --- |
| WSL host `eth0` | DHCP `172.24.165.249/20` during this run | Host connectivity; kept host-managed |
| Compose bridge `harvestlink-net` | `10.77.0.0/24`, gateway `.1` | Isolated local app network |
| Compose app | `10.77.0.10`, hostname `harvestlink` | Stable container address |
| Kind Podman bridge | `10.90.0.0/24`, gateway `.1` | Single-node cluster transport |
| Kubernetes pods | `10.244.0.0/16` | Cluster-internal workload addresses |
| Kubernetes Services | `10.96.0.0/12` | Stable cluster service addresses |
| Kubernetes application | NodePort `30080`, mapped to `127.0.0.1:8082` | Local-only functional test |
| User systemd demo | `127.0.0.1:18081` | Local service-management check |

The WSL host address is assigned by the environment and was not changed. The application is bound to loopback for host access; no firewall rules or public listeners are required. The cluster network disables Podman DNS because its default DNS address conflicted with an existing resolver in this WSL environment.

## Technology choices

Node.js 24 uses the built-in HTTP module, avoiding runtime dependencies for a small read-only API. Docker Compose provides a quick local deployment with a dedicated bridge and resource isolation. Kubernetes manifests use a ConfigMap for non-secret settings, a two-replica Deployment with readiness/liveness probes, explicit CPU/memory bounds, and a loopback-only Kind NodePort for validation. Git preserves staged implementation history and a merged feature branch. All sample capacity data is synthetic; no credentials or personal data are required.
