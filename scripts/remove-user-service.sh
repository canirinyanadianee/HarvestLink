#!/usr/bin/env bash
set -euo pipefail

unit_file="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/harvestlink.service"
systemctl --user disable --now harvestlink.service
rm -f "$unit_file"
systemctl --user daemon-reload
systemctl --user reset-failed harvestlink.service 2>/dev/null || true
printf 'Removed the temporary HarvestLink user service.\n'
