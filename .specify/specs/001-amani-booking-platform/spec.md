# Feature Specification: Amani Khalil Booking Platform & Offline Mobile Admin PWA

- **Spec ID:** `001-amani-booking-platform`
- **Status:** Implemented (Baseline + Offline Admin PWA + Performance Pass)
- **Updated:** 2026-12-09

---

## 1. Problem & Goal
Amani Khalil provides private luxury makeup sessions at clients' homes and venues in Riyadh, Saudi Arabia. The platform must:
1. Build instant visitor trust and convert mobile visitors into confirmed bookings with a 30% deposit in under 2 minutes.
2. Give Amani (and staff) a **mobile-installable Admin Dashboard** that works **even without internet**—allowing bookings, status updates, blocked dates, and client notes to be managed offline and synced automatically to Supabase once online.

---

## 2. User Stories & Acceptance Scenarios

### Story 1 — Guest Booking Flow (Priority: P1)
- **As a** bride or event client in Riyadh, **I want to** browse packages, pick a date/time/area, add extras, and confirm my booking without creating an account.
- **Acceptance Criteria:**
  1. Selecting a package, add-ons, and Riyadh area dynamically calculates total, 30% deposit, and remaining balance in SAR.
  2. Submitting the booking creates a booking record (`#AK-...`), invoice (`INV-...`), and CRM customer profile via Supabase `create_booking` RPC (with local fallback when offline) and navigates to `/book/confirmation`.

### Story 2 — Mobile-Installable Admin Dashboard (Priority: P1)
- **As** Amani, **I want to** install the Admin Dashboard onto my phone's home screen **so that** it opens full-screen directly into `/admin` like a native app.
- **Acceptance Criteria:**
  1. `manifest.webmanifest` defines `start_url: "/admin?source=pwa"`, `display: "standalone"`, RTL Arabic metadata, `192x192` and `512x512` icons, and quick shortcuts for Bookings, Calendar, and Clients.
  2. Android Chrome users see an in-app install button (`beforeinstallprompt`), and iOS Safari users get a guided "Add to Home Screen" modal.
  3. On mobile viewports, a fixed bottom navigation bar provides 1-tap access to Home, Bookings, `+ New Booking`, Calendar, and Clients.

### Story 3 — Offline Booking Management & Auto-Sync (Priority: P1)
- **As** Amani, **I want to** open `/admin/bookings`, `/admin/calendar`, and `/admin/customers` without internet, create or update bookings, and block dates **so that** my work is never lost at venues with poor reception.
- **Acceptance Criteria:**
  1. Opening `/admin` online caches all authenticated `/admin/*` pages in the Service Worker (`public/sw.js`) for offline navigation.
  2. When offline, `createBooking`, `updateBookingStatus`, `deleteBooking`, `toggleBlockedDate`, `updateCustomerNotes`, `deleteInvoice`, `deleteCustomer`, and package edits persist to `localStorage` and enqueue into `amani_offline_queue_v1`.
  3. When connectivity returns (`online` event) or the user taps the **Sync** pill, queued mutations replay in order to Supabase before refreshing server state.

### Story 4 — Fast Startup & Snappy Navigation (Priority: P2)
- **As a** mobile visitor or admin, **I want** pages to load quickly without blocking network calls or heavy scripts.
- **Acceptance Criteria:**
  1. Public routes skip server-side Supabase auth checks in middleware.
  2. Unauthenticated `/admin` requests without a Supabase auth cookie redirect immediately without a network call.
  3. Concurrent store refreshes and `localStorage` writes are deduplicated/debounced, and background SW precaching is deferred until after initial render.

---

## 3. Functional Requirements
- **FR-001:** Bilingual Arabic (`ar`, RTL) and English (`en`, LTR) support across all public and admin routes.
- **FR-002:** Live Supabase sync with Realtime subscriptions (`postgres_changes`) and automatic fallback to `localStorage` snapshot (`amani_app_state_v1`).
- **FR-003:** Coalescing offline queue (`lib/offline-queue.ts`) so repeated status updates, create-then-delete, or toggle-on-then-off cancel out cleanly before replay.
- **FR-004:** Admin routes protected by Supabase `is_admin()` RPC (with dev bypass only in non-production or explicit `admin_dev_session` cookie).

---

## 4. Non-Functional Requirements
- **Offline Safety:** Never cache `/admin/login` redirects as authenticated admin HTML; never intercept `/api/*` or `supabase.co` requests in `sw.js`.
- **Performance:** `lazyOnload` for analytics, `display=swap` on trimmed Google Fonts, dynamic splitting between `SiteHeader` and `AdminChrome`.

---

## 5. Out of Scope (Current Phase)
- Live Saudi payment gateway webhook settlement (currently structured behind invoice/payment method records).
- Multi-artist team scheduling UI (data model supports extension).
