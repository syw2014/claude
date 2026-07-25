# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository. Equivalent instructions for other agents live in [AGENTS.md](AGENTS.md) (Codex and other AGENTS.md-reading tools) and [GEMINI.md](GEMINI.md) (Gemini CLI / Antigravity) — keep all three in sync when conventions here change.

## Purpose

This repository is a log/journal of projects created with Claude Code — a record of work results, not a single buildable application. There is no repo-wide build, lint, or test tooling; each project subdirectory manages its own.

## Current contents

- `workbuddy-clone/` — Electron app clone (electron-vite + React + TypeScript). Has its own `package.json` with `dev`/`build`/`typecheck`/`test`/`e2e` scripts; work from inside that directory.
- `ai-short-drama/` — AI short-drama script and production-asset package (scripts, character turnarounds, storyboards).
- `YYYY-MM-DD/` folders (e.g. `2026-07-22/`, `2026-07-23/`) — dated working/output folders, one per day of task work (see "Daily work folders" below).

## Working in this repository

- Since this repo tracks multiple distinct Claude Code projects/sessions rather than one codebase, expect each project's work to live in its own subdirectory (or its own commit history) rather than sharing a common build system.
- When a new project/session is added here, treat it as self-contained: look for its own README, package manifest, or config within its subdirectory rather than assuming repo-wide conventions.
- Update this CLAUDE.md (and AGENTS.md / GEMINI.md alongside it) as real structure emerges, so future instances don't have to rediscover it from scratch.

## Daily work folders

At the start of any task in this repo, use a date-based working directory to keep temporary/output files organized:

1. Check whether a folder for today's date (`YYYY-MM-DD`, e.g. `2026-07-22`) already exists at the repo root.
2. If it doesn't exist, create it.
3. Put temporary files and work results from the current task into that day's folder.
