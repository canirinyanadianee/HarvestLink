#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$project_root"

kubectl apply -k deploy/kubernetes
kubectl rollout status deployment/harvestlink --timeout=120s
kubectl get deployment,pods,service -l app.kubernetes.io/name=harvestlink -o wide
