# Implementation Plan: [FEATURE NAME]

- **Spec:** `[NNN-feature-slug]/spec.md`
- **Status:** Draft | Approved | Completed

---

## 1. Technical Approach
Summarize the chosen architecture and why alternatives were not selected.

## 2. Constitution Check
- [ ] Follows Arabic-first RTL/LTR bilingual rules
- [ ] No hardcoded secrets or `sbp_*` tokens
- [ ] Preserves offline queue / SW cache safety (if touching store/PWA)
- [ ] Keeps middleware & initial load fast

## 3. Data Model & API / Supabase Changes
- Tables / Columns:
- RPCs / RLS Policies:
- LocalStorage / Offline Queue impact:

## 4. File Map
| File | Action | Purpose |
|---|---|---|
| `path/to/file.ts` | Create / Modify | ... |

## 5. Verification Plan
- Unit tests:
- Typecheck & Lint:
- Build & Manual Mobile/Offline check:
