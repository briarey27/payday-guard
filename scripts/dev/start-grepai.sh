#!/usr/bin/env bash

set -euo pipefail

if ! command -v grepai >/dev/null 2>&1; then
  echo "grepai is not installed"
  exit 1
fi

status_output="$(grepai watch --status 2>&1 || true)"

if printf '%s\n' "${status_output}" | grep -q '^Status: running'; then
  printf '%s\n' "${status_output}"
  exit 0
fi

grepai watch --background
