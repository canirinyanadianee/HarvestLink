#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
node_bin="$(command -v node)"
unit_dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
unit_file="$unit_dir/harvestlink.service"

mkdir -p "$unit_dir"
cat >"$unit_file" <<EOF
[Unit]
Description=HarvestLink demo API
After=network.target

[Service]
Type=simple
WorkingDirectory=$project_root
Environment=PORT=18081
Environment=HOST=127.0.0.1
Environment="COOPERATIVE_NAME=Northbank Urban Growers"
Environment=DAILY_CAPACITY_KG=800
ExecStart=$node_bin $project_root/src/server.js
Restart=on-failure
RestartSec=2
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=read-only
PrivateTmp=true

[Install]
WantedBy=default.target
EOF

systemctl --user daemon-reload
systemctl --user enable harvestlink.service
systemctl --user restart harvestlink.service
systemctl --user --no-pager --full status harvestlink.service
