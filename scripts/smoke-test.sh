#!/usr/bin/env bash
set -euo pipefail

base_url="${BASE_URL:-http://127.0.0.1:8080}"
printf 'Running smoke tests against %s\n' "$base_url"
curl --fail --silent --show-error "$base_url/healthz"
printf '\n'
curl --fail --silent --show-error "$base_url/readyz"
printf '\n'
curl --fail --silent --show-error "$base_url/api/v1/summary"
printf '\n'
