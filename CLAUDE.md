# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

This repository is a log/journal of projects created with Claude Code — a record of work results, not a single buildable application. It currently contains no files other than this one; there is no build, lint, or test tooling to run yet.

## Working in this repository

- Since this repo tracks multiple distinct Claude Code projects/sessions rather than one codebase, expect each project's work to live in its own subdirectory (or its own commit history) rather than sharing a common build system.
- When a new project/session is added here, treat it as self-contained: look for its own README, package manifest, or config within its subdirectory rather than assuming repo-wide conventions.
- Update this CLAUDE.md as real structure emerges (e.g., once there's a consistent per-project layout, or shared commands), so future instances don't have to rediscover it from scratch.

## Daily work folders

At the start of any task in this repo, use a date-based working directory to keep temporary/output files organized:

1. Check whether a folder for today's date (`YYYY-MM-DD`, e.g. `2026-07-22`) already exists at the repo root.
2. If it doesn't exist, create it.
3. Put temporary files and work results from the current task into that day's folder.
