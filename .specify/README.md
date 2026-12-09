# Amani Khalil — Spec Kit (`.specify/`)

This directory contains the living **Spec Kit** for the **Amani Khalil Booking App & Offline Mobile Admin PWA**, following the Spec-Driven Development structure.

## Directory Layout
- `memory/constitution.md` — Project constitution, business rules, tech stack invariants, security guardrails, and verification gates.
- `templates/` — Reusable templates (`spec-template.md`, `plan-template.md`, `tasks-template.md`) for new features.
- `specs/001-amani-booking-platform/` — Active baseline specification, architecture plan, and task checklist for the platform:
  - `spec.md` — Product requirements, user stories, and acceptance criteria.
  - `plan.md` — Technical architecture, Supabase integration, offline-first PWA design, and performance strategy.
  - `tasks.md` — Completed baseline tasks and remaining optimization/verification items.

## Adding a New Feature
1. Create a new folder `specs/002-<feature-slug>/`.
2. Copy `templates/spec-template.md` → `spec.md` and define user stories + acceptance criteria.
3. Copy `templates/plan-template.md` → `plan.md` and validate against `memory/constitution.md`.
4. Copy `templates/tasks-template.md` → `tasks.md` and execute tasks in order.
