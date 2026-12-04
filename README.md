# HarvestLink

HarvestLink is a small, read-only API for a fictional urban-grower cooperative. It publishes non-personal daily produce capacity data for pickup coordinators. The example is deliberately self-contained: it uses Node.js built-ins, Docker, Kubernetes manifests, and repeatable smoke tests.

## Local checks

```sh
node --test
docker build -t harvestlink:local .
docker compose up -d
curl -fsS http://127.0.0.1:8080/healthz
curl -fsS http://127.0.0.1:8080/api/v1/summary
docker compose down
```

## Kubernetes

The manifests are in `deploy/kubernetes/`. On a Kind-capable Docker host, build and load the local image, then create and deploy the cluster:

```sh
kind create cluster --config deploy/kind/cluster.yaml --name harvestlink
kind load docker-image harvestlink:local --name harvestlink
kubectl apply -k deploy/kubernetes
kubectl rollout status deployment/harvestlink
curl -fsS http://127.0.0.1:8082/api/v1/summary
```

The Kind-only node-port mapping binds to host loopback (`127.0.0.1:8082`). Scale with `kubectl scale deployment/harvestlink --replicas=3`. No real cooperative data or credentials are included.

## Evidence and report

`report/` contains the report source and generated PDF. `evidence/` contains captured command output from this working copy. Student registration details and an assessor-accessible Git remote were not supplied; the report marks these fields as missing rather than inventing them.
