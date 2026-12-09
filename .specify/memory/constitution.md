# Amani Khalil Booking App — Project Constitution

> **Purpose:** Non-negotiable architectural, product, security, and engineering principles for the **Amani Khalil** bilingual booking platform and offline-capable mobile admin PWA.

---

## 1. Product Identity & Surfaces
1. **Primary Goal:** Visitors trust Amani Khalil within seconds (certifications, verified reviews, gallery) and complete a guest booking with deposit in under 2 minutes on mobile.
2. **Three Core Surfaces:**
   - **Public Marketing & Trust Site:** `/`, `/about`, `/services`, `/services/vip-bridal`, `/bridal-makeup-riyadh`, `/occasion-makeup-riyadh`, `/gallery`, `/reviews`, `/blog`, `/faq`, `/contact`, `/policies`.
   - **Guest Booking Flow:** `/book` and `/book/confirmation` (no client account required).
   - **Admin Dashboard (Installable Offline PWA):** `/admin`, `/admin/bookings`, `/admin/calendar`, `/admin/services`, `/admin/services/new`, `/admin/invoices`, `/admin/customers`, `/admin/content`, `/admin/blog`, `/admin/settings`, `/admin/login`.

---

## 2. Business Rules (Source of Truth)
- **Arabic-First Bilingual UX:** Arabic (`ar`, `dir="rtl"`) is the default locale; English (`en`, `dir="ltr"`) is supported seamlessly via `LanguageProvider`.
- **Currency & Timezone:** All monetary values are in **SAR**; scheduling assumes `Asia/Riyadh` (UTC+3).
- **Dynamic Pricing:** Service prices, deposit percentages, travel fees, and add-ons live in Supabase (`service_packages`, `addons`, `riyadh_areas`) and are editable from `/admin/services`. Never hardcode final prices in UI components.
- **Guest-First Booking:** Clients book using name, phone, date, time slot, area/venue, and package without creating an account.
- **Reviews Integrity:** Reviews are moderated (`approved`, `featured`) via the admin dashboard.

---

## 3. Technical Stack Invariants
- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript.
- **Styling & UI:** Tailwind CSS v4 + Radix UI / shadcn primitives + `lucide-react` icons + `sonner` toasts.
- **Backend & Realtime Sync:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`) with Row-Level Security (RLS) and RPCs (`get_admin_dashboard_snapshot`, `create_booking`, `admin_update_booking_status`, `admin_delete_booking`, `admin_update_customer_notes`, `admin_delete_invoice`, `admin_delete_customer`, `is_admin`).
- **State & Offline Resilience:** `AppStoreProvider` (`providers/app-store-provider.tsx`) maintains optimistic local state, persists snapshots to `localStorage`, and queues offline mutations via `lib/offline-queue.ts` for automatic replay when online.
- **Installable Mobile Admin PWA:** `app/manifest.ts` (`start_url: "/admin?source=pwa"`), `public/sw.js`, `providers/pwa-provider.tsx`, and `app/offline/page.tsx`.

---

## 4. Security & Performance Guardrails
1. **No Secret Keys in Client Code:** Client bundles may only use `NEXT_PUBLIC_SUPABASE_URL` and publishable/anon keys (`lib/supabase/config.ts`). Personal access tokens (`sbp_*`) or service-role keys must never be committed or stored in client code.
2. **Auth-Safe Caching:** Service Worker (`public/sw.js`) must never cache `/admin/login` redirects as authenticated `/admin/*` pages, and must bypass `/api/*` and `supabase.co` requests.
3. **Middleware Fast Paths:** `lib/supabase/middleware.ts` must skip Supabase network round-trips on public routes and unauthenticated `/admin` requests (cookie pre-check) to keep TTFB fast.
4. **Non-Blocking Startup:** Background precaching (`providers/pwa-provider.tsx`) and analytics (`lazyOnload`) must defer until after initial render; concurrent Supabase refreshes must be deduplicated (`inFlightRefreshRef`).

---

## 5. Verification Gates
Before marking any feature or fix complete:
1. `npx tsc --noEmit` passes with 0 errors.
2. `npx eslint` on all touched files passes with 0 errors.
3. `npx next build --webpack` compiles and passes TypeScript cleanly.
4. Unit tests in `lib/__tests__/` and component tests pass via Vitest (`npm test`).
