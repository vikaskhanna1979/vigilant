#!/usr/bin/env bash
# Create and use a Python virtual environment for PN360.
# Backend services run via Docker Compose; UI is built on the host with npm.

set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -z "$VIRTUAL_ENV" ]]; then
  if [[ ! -d ".venv" ]]; then
    echo "Creating virtual environment at .venv ..."
    python3 -m venv .venv
  fi
  echo "Activate with: source .venv/bin/activate  (or .venv\\Scripts\\activate on Windows)"
  echo "Then run: docker compose up -d   # backend"
  echo "         cd portal && npm install && npm run dev   # UI on host"
else
  echo "Already in a virtual environment: $VIRTUAL_ENV"
fi
