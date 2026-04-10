#!/usr/bin/env bash

set -euo pipefail

if ! command -v ollama >/dev/null 2>&1; then
  echo "ollama is not installed"
  exit 1
fi

is_ollama_reachable() {
  curl --silent --show-error --max-time 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1
}

if is_ollama_reachable; then
  echo "Ollama is already running on 127.0.0.1:11434"
  exit 0
fi

if command -v brew >/dev/null 2>&1; then
  service_status="$(brew services list 2>/dev/null | awk '$1 == "ollama" { print $2 }')"
  if [[ "${service_status:-}" != "started" ]]; then
    brew services start ollama >/dev/null
  fi

  for _ in {1..10}; do
    if is_ollama_reachable; then
      echo "Started Ollama via brew services"
      exit 0
    fi
    sleep 1
  done
fi

log_file="${TMPDIR:-/tmp}/ollama-serve.log"
nohup ollama serve >"${log_file}" 2>&1 < /dev/null &

for _ in {1..10}; do
  if is_ollama_reachable; then
    echo "Started Ollama in detached mode"
    echo "Log: ${log_file}"
    exit 0
  fi
  sleep 1
done

echo "Failed to start Ollama"
echo "Log: ${log_file}"
exit 1
