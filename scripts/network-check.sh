#!/usr/bin/env bash
set -euo pipefail

printf 'Identity: %s@%s\n' "$(id -un)" "$(hostname)"
printf '\nAddresses:\n'
ip -brief address
printf '\nRoutes:\n'
ip route
printf '\nDNS resolution:\n'
getent hosts localhost
printf '\nListening application port:\n'
ss -ltn | grep -E ':(8080|18081|8082)([[:space:]]|$)'
