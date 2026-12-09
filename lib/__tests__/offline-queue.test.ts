import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  OFFLINE_QUEUE_KEY,
  enqueueOfflineMutation,
  getOfflineQueue,
  isLikelyNetworkError,
  replayOfflineQueue,
  saveOfflineQueue,
} from "@/lib/offline-queue";
import type { SupabaseClient } from "@supabase/supabase-js";

describe("offline-queue", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });
  });

  it("coalesces repeated status updates for the same booking ref", () => {
    enqueueOfflineMutation({
      type: "update_booking_status",
      payload: { ref: "AK-2025-1001", status: "CONFIRMED" },
    });
    enqueueOfflineMutation({
      type: "update_booking_status",
      payload: { ref: "AK-2025-1001", status: "COMPLETED" },
    });

    const queue = getOfflineQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].type).toBe("update_booking_status");
    if (queue[0].type === "update_booking_status") {
      expect(queue[0].payload.status).toBe("COMPLETED");
    }
  });

  it("cancels out an offline-created booking if deleted before sync", () => {
    enqueueOfflineMutation({
      type: "create_booking",
      payload: {
        id: "b-1",
        ref: "AK-2025-9999",
        client_name: "نورة",
        phone: "0500000000",
        package_id: "vip-bridal",
        date: "2026-12-20",
        time_slot: "16:00",
        location_type: "CLIENT_HOME",
        venue: "الرياض",
        area_id: "north",
        total_amount: 2800,
        deposit_amount: 840,
        remaining_amount: 1960,
        status: "CONFIRMED",
        addon_ids: [],
        notes: "",
        skin_type: "",
        invoice: {
          id: "inv-1",
          invoice_number: "INV-2025-9999",
          issue_date: "2026-12-09",
          payment_method: "Apple Pay",
          status: "مدفوع العربون (30%)",
        },
      },
    });
    enqueueOfflineMutation({
      type: "update_booking_status",
      payload: { ref: "AK-2025-9999", status: "COMPLETED" },
    });
    enqueueOfflineMutation({
      type: "delete_booking",
      payload: { ref: "AK-2025-9999", id: "b-1" },
    });

    expect(getOfflineQueue()).toHaveLength(0);
  });

  it("cancels toggling a blocked date on and back off while offline", () => {
    enqueueOfflineMutation({
      type: "toggle_blocked_date",
      payload: { date: "2026-12-25", block: true },
    });
    enqueueOfflineMutation({
      type: "toggle_blocked_date",
      payload: { date: "2026-12-25", block: false },
    });

    expect(getOfflineQueue()).toHaveLength(0);
  });

  it("detects network errors reliably", () => {
    expect(isLikelyNetworkError(new Error("TypeError: Failed to fetch"))).toBe(true);
    expect(isLikelyNetworkError({ message: "DATE_BLOCKED" })).toBe(false);
  });

  it("replays queued mutations in order and clears synced items", async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null });
    const mockSupabase = { rpc } as unknown as SupabaseClient;

    saveOfflineQueue([]);
    enqueueOfflineMutation({
      type: "update_booking_status",
      payload: { ref: "AK-2025-1001", status: "CONFIRMED" },
    });
    enqueueOfflineMutation({
      type: "update_customer_notes",
      payload: { id: "c-1", notes: "بشرة حساسة" },
    });

    const result = await replayOfflineQueue(mockSupabase);
    expect(result).toEqual({ synced: 2, remaining: 0, failed: 0 });
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem(OFFLINE_QUEUE_KEY)).toBe("[]");
  });

  it("preserves remaining queue items if a network error occurs mid-replay", async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { message: "Failed to fetch" } });
    const mockSupabase = { rpc } as unknown as SupabaseClient;

    enqueueOfflineMutation({
      type: "update_booking_status",
      payload: { ref: "AK-2025-1001", status: "CONFIRMED" },
    });
    enqueueOfflineMutation({
      type: "update_customer_notes",
      payload: { id: "c-1", notes: "VIP" },
    });

    const result = await replayOfflineQueue(mockSupabase);
    expect(result).toEqual({ synced: 1, remaining: 1, failed: 0 });
    expect(getOfflineQueue()).toHaveLength(1);
  });
});
