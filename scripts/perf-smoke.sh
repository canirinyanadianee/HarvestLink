#!/usr/bin/env bash
set -euo pipefail

base_url="${BASE_URL:-http://127.0.0.1:8080}"
requests="${REQUESTS:-20}"
if [[ ! "$requests" =~ ^[1-9][0-9]*$ ]]; then
  printf 'REQUESTS must be a positive integer\n' >&2
  exit 2
fi

timings="$(mktemp)"
trap 'rm -f "$timings"' EXIT
for ((index = 0; index < requests; index += 1)); do
  curl --fail --silent --show-error --output /dev/null \
    --write-out '%{time_total}\n' "$base_url/api/v1/summary" >>"$timings"
done

awk -v count="$requests" '
  NR == 1 || $1 < min { min = $1 }
  NR == 1 || $1 > max { max = $1 }
  { total += $1 }
  END {
    printf "requests=%d min_ms=%.3f mean_ms=%.3f max_ms=%.3f\n",
      count, min * 1000, total / NR * 1000, max * 1000
  }
' "$timings"
