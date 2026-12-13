#!/bin/zsh
# Waits for Adaption invent, then builds context and runs E2 (Odia + Adaption context).
set -e
cd "$(dirname "$0")"
.venv/bin/python adaption_jobs.py fetch invent odia_explain.jsonl
.venv/bin/python build_context.py
.venv/bin/python eval_mcq.py --lang or --context
