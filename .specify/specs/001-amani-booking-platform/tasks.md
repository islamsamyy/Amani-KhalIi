# Tasks: Amani Khalil Booking Platform & Offline Mobile Admin PWA

- **Plan:** `001-amani-booking-platform/plan.md`

---

## Phase 1: Core Platform & Supabase Integration (Done)
- [x] T001 Public marketing & trust pages (`/`, `/about`, `/services`, `/gallery`, `/reviews`, `/blog`, `/faq`, `/contact`, `/policies`)
- [x] T002 Guest booking flow (`/book`, `/book/confirmation`) with dynamic SAR pricing & deposit calculation
- [x] T003 Admin dashboard pages (`/admin`, `/bookings`, `/calendar`, `/services`, `/invoices`, `/customers`, `/content`, `/blog`, `/settings`)
- [x] T004 Supabase schema, RLS policies, and RPCs (`supabase/schema.sql`, `002`–`005`)

## Phase 2: Mobile-Installable Offline Admin PWA (Done)
- [x] T005 Generate `192x192` and `512x512` PWA icons (`public/icons/`)
- [x] T006 Add Web App Manifest (`app/manifest.ts`) and PWA metadata (`app/layout.tsx`)
- [x] T007 Implement Service Worker (`public/sw.js`) and `/offline` fallback (`app/offline/page.tsx`)
- [x] T008 Build coalescing offline mutation queue (`lib/offline-queue.ts`) + unit tests (`lib/__tests__/offline-queue.test.ts`)
- [x] T009 Integrate offline queuing & auto-sync into `providers/app-store-provider.tsx`
- [x] T010 Add `PwaProvider` (`providers/pwa-provider.tsx`) and mobile install/offline/bottom-nav UX (`components/admin-chrome.tsx`)

## Phase 3: Performance Optimization (Done)
- [x] T011 Add middleware fast-paths for public routes and cookie-less admin hits (`lib/supabase/middleware.ts`)
- [x] T012 Defer & throttle SW precaching (`providers/pwa-provider.tsx`) and sequentialize `sw.js` precache fetches
- [x] T013 Trim Google Fonts, remove unused Material Symbols font, and move Clarity to `lazyOnload` (`app/layout.tsx`)
- [x] T014 Deduplicate concurrent Supabase refreshes and debounce `localStorage` writes (`providers/app-store-provider.tsx`)
- [x] T015 Code-split `SiteHeader` and `AdminChrome` (`components/interactive-shell.tsx`)

## Phase 4: Remaining Recommended Tasks
- [ ] T016 Compress large gallery images (`public/gallery/IMG_5729.webp`, `IMG_5730.webp`, `IMG_5731.webp`) from ~2 MB to ~150–250 KB and remove unused `public/image 2 amani`
- [ ] T017 Reinstall `node_modules` (`npm install`) so `@esbuild/win32-x64` matches the local platform and run full `npm test`
- [ ] T018 Commit and push performance + Spec Kit updates to `origin/main`
