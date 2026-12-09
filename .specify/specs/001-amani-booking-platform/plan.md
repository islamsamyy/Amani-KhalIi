# Implementation Plan: Amani Khalil Booking Platform & Offline Mobile Admin PWA

- **Spec:** `001-amani-booking-platform/spec.md`
- **Status:** Implemented

---

## 1. Architecture Overview
The application uses **Next.js 16 (App Router)** with a unified client state & sync layer (`AppStoreProvider`) backed by **Supabase** (PostgreSQL + Auth + RLS + RPC + Realtime) and a **Service Worker + Offline Mutation Queue** for mobile offline resilience.

```text
[Mobile / Desktop Browser]
   │
   ├─► public/sw.js (v2) ──► Cache-first /_next/static, Stale-while-revalidate assets/fonts
   │                      └─ Network-first (2.5s timeout) for pages + /offline fallback
   │
   ├─► Next.js Middleware (proxy.ts → lib/supabase/middleware.ts)
   │    ├─ Public routes: immediate pass-through (0ms Supabase overhead)
   │    └─ /admin/*: cookie pre-check → Supabase getUser() + is_admin() RPC
   │
   └─► AppStoreProvider (providers/app-store-provider.tsx)
        ├─ Optimistic React state + debounced localStorage snapshot (amani_app_state_v1)
        ├─ Online: Supabase RPCs/queries + deduplicated refresh + Realtime sync
        └─ Offline: lib/offline-queue.ts (amani_offline_queue_v1) → auto-replay on reconnect
```

---

## 2. Constitution Check
- [x] Bilingual RTL (`ar`) / LTR (`en`) via `LanguageProvider`
- [x] No `sbp_*` personal access tokens or service-role secrets in client code
- [x] Service Worker bypasses `/api/*` and `supabase.co`, and refuses to cache `/admin/login` redirects
- [x] Middleware fast-paths public routes and cookie-less `/admin` requests

---

## 3. Key Files & Responsibilities
| File | Role |
|---|---|
| `app/manifest.ts` | PWA manifest targeting `/admin?source=pwa`, standalone mode, RTL, shortcuts |
| `public/icons/icon-192.png`, `icon-512.png` | Mobile home-screen & maskable app icons |
| `public/sw.js` | Service Worker (`amani-shell-v2`, `amani-pages-v2`, `amani-assets-v2`) |
| `app/offline/page.tsx` | Bilingual offline fallback page with Bookings & Calendar links |
| `lib/offline-queue.ts` | Coalescing mutation queue (`enqueueOfflineMutation`, `replayOfflineQueue`) |
| `providers/pwa-provider.tsx` | SW registration, deferred 12h-throttled precaching, Android/iOS install handling |
| `providers/app-store-provider.tsx` | Store state, Supabase sync, offline queuing, deduplicated refresh |
| `components/admin-chrome.tsx` | Desktop sidebar, top bar (offline/sync pill, install button), mobile bottom nav, iOS guide |
| `components/interactive-shell.tsx` | Dynamic code-splitting of `SiteHeader` vs `AdminChrome` |
| `lib/supabase/middleware.ts` | Fast-path auth gating for `/admin/*` |
| `app/layout.tsx` | PWA viewport/metadata, trimmed fonts, `lazyOnload` analytics |

---

## 4. Verification Plan
- `npx tsc --noEmit` — 0 TypeScript errors.
- `npx eslint` on all touched files — 0 errors.
- `npx next build --webpack` — production build & TypeScript check pass.
- Unit tests in `lib/__tests__/offline-queue.test.ts` cover coalescing, cancellation, network error detection, and ordered replay.
