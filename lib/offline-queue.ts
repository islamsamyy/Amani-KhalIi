import type { SupabaseClient } from "@supabase/supabase-js";
import type { BookingRecord, ServicePackage } from "@/features/data/initial-data";

export const OFFLINE_QUEUE_KEY = "amani_offline_queue_v1";
export const LAST_SYNCED_KEY = "amani_last_synced_at_v1";

export type OfflineMutation =
  | {
      id: string;
      type: "create_booking";
      createdAt: string;
      payload: {
        id: string;
        ref: string;
        client_name: string;
        phone: string;
        package_id: string;
        date: string;
        time_slot: string;
        location_type: string;
        venue: string;
        area_id: string;
        total_amount: number;
        deposit_amount: number;
        remaining_amount: number;
        status: BookingRecord["status"];
        addon_ids: string[];
        notes: string;
        skin_type: string;
        invoice: {
          id: string;
          invoice_number: string;
          issue_date: string;
          payment_method: string;
          status: string;
        };
      };
    }
  | {
      id: string;
      type: "update_booking_status";
      createdAt: string;
      payload: {
        ref: string;
        status: BookingRecord["status"];
      };
    }
  | {
      id: string;
      type: "delete_booking";
      createdAt: string;
      payload: {
        ref: string;
        id: string;
      };
    }
  | {
      id: string;
      type: "toggle_blocked_date";
      createdAt: string;
      payload: {
        date: string;
        block: boolean;
      };
    }
  | {
      id: string;
      type: "update_customer_notes";
      createdAt: string;
      payload: {
        id: string;
        notes: string;
      };
    }
  | {
      id: string;
      type: "delete_invoice";
      createdAt: string;
      payload: {
        idOrNum: string;
      };
    }
  | {
      id: string;
      type: "delete_customer";
      createdAt: string;
      payload: {
        id: string;
      };
    }
  | {
      id: string;
      type: "add_package";
      createdAt: string;
      payload: ServicePackage;
    }
  | {
      id: string;
      type: "update_package";
      createdAt: string;
      payload: {
        id: string;
        dbUpdates: Record<string, unknown>;
      };
    }
  | {
      id: string;
      type: "toggle_package_active";
      createdAt: string;
      payload: {
        id: string;
        active: boolean;
      };
    }
  | {
      id: string;
      type: "delete_package";
      createdAt: string;
      payload: {
        id: string;
      };
    };

export type NewOfflineMutation =
  | Omit<Extract<OfflineMutation, { type: "create_booking" }>, "id" | "createdAt">
  | Omit<Extract<OfflineMutation, { type: "update_booking_status" }>, "id" | "createdAt">
  | Omit<Extract<OfflineMutation, { type: "delete_booking" }>, "id" | "createdAt">
  | Omit<Extract<OfflineMutation, { type: "toggle_blocked_date" }>, "id" | "createdAt">
  | Omit<Extract<OfflineMutation, { type: "update_customer_notes" }>, "id" | "createdAt">
  | Omit<Extract<OfflineMutation, { type: "delete_invoice" }>, "id" | "createdAt">
  | Omit<Extract<OfflineMutation, { type: "delete_customer" }>, "id" | "createdAt">
  | Omit<Extract<OfflineMutation, { type: "add_package" }>, "id" | "createdAt">
  | Omit<Extract<OfflineMutation, { type: "update_package" }>, "id" | "createdAt">
  | Omit<Extract<OfflineMutation, { type: "toggle_package_active" }>, "id" | "createdAt">
  | Omit<Extract<OfflineMutation, { type: "delete_package" }>, "id" | "createdAt">;

export function isBrowserOnline(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine !== false;
}

export function isLikelyNetworkError(err: unknown): boolean {
  if (!isBrowserOnline()) return true;
  if (!err) return false;

  const message =
    typeof err === "string"
      ? err
      : typeof err === "object" && "message" in err
      ? String((err as { message?: unknown }).message || "")
      : "";

  const lower = message.toLowerCase();
  return (
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("network request failed") ||
    lower.includes("load failed") ||
    lower.includes("fetch failed") ||
    lower.includes("aborted") ||
    lower.includes("timeout") ||
    lower.includes("offline")
  );
}

export function getOfflineQueue(): OfflineMutation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(queue: OfflineMutation[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore quota errors
  }
}

export function enqueueOfflineMutation(
  mutation: NewOfflineMutation
): OfflineMutation[] {
  const current = getOfflineQueue();
  const entry = {
    ...mutation,
    id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  } as OfflineMutation;

  let next = [...current];

  if (entry.type === "update_booking_status") {
    // Coalesce repeated status updates for the same booking
    next = next.filter(
      (m) =>
        !(
          m.type === "update_booking_status" &&
          m.payload.ref === entry.payload.ref
        )
    );
    next.push(entry);
  } else if (entry.type === "delete_booking") {
    const createdOffline = next.some(
      (m) =>
        m.type === "create_booking" && m.payload.ref === entry.payload.ref
    );
    // Remove any pending create or status updates for this booking
    next = next.filter(
      (m) =>
        !(
          (m.type === "create_booking" ||
            m.type === "update_booking_status") &&
          m.payload.ref === entry.payload.ref
        )
    );
    // Only queue delete on server if the booking wasn't created offline
    if (!createdOffline) {
      next.push(entry);
    }
  } else if (entry.type === "toggle_blocked_date") {
    const existingIdx = next.findIndex(
      (m) =>
        m.type === "toggle_blocked_date" &&
        m.payload.date === entry.payload.date
    );
    if (existingIdx !== -1) {
      const existing = next[existingIdx];
      if (
        existing.type === "toggle_blocked_date" &&
        existing.payload.block !== entry.payload.block
      ) {
        // Toggled back to original state -> cancel both
        next.splice(existingIdx, 1);
      } else {
        next[existingIdx] = entry;
      }
    } else {
      next.push(entry);
    }
  } else if (entry.type === "update_customer_notes") {
    next = next.filter(
      (m) =>
        !(
          m.type === "update_customer_notes" &&
          m.payload.id === entry.payload.id
        )
    );
    next.push(entry);
  } else if (entry.type === "toggle_package_active") {
    next = next.filter(
      (m) =>
        !(
          m.type === "toggle_package_active" &&
          m.payload.id === entry.payload.id
        )
    );
    next.push(entry);
  } else {
    next.push(entry);
  }

  saveOfflineQueue(next);
  return next;
}

async function executeMutation(
  supabase: SupabaseClient,
  item: OfflineMutation
): Promise<{ ok: boolean; networkError?: boolean; errorMessage?: string }> {
  try {
    switch (item.type) {
      case "create_booking": {
        const { error } = await supabase.rpc("create_booking", {
          p: item.payload,
        });
        if (error) {
          return {
            ok: false,
            networkError: isLikelyNetworkError(error),
            errorMessage: error.message,
          };
        }
        return { ok: true };
      }

      case "update_booking_status": {
        const { error } = await supabase.rpc("admin_update_booking_status", {
          p_ref: item.payload.ref,
          p_status: item.payload.status,
        });
        if (error) {
          return {
            ok: false,
            networkError: isLikelyNetworkError(error),
            errorMessage: error.message,
          };
        }
        return { ok: true };
      }

      case "delete_booking": {
        const rpcRes = await supabase.rpc("admin_delete_booking", {
          p_ref: item.payload.ref,
        });
        if (rpcRes.error) {
          if (isLikelyNetworkError(rpcRes.error)) {
            return {
              ok: false,
              networkError: true,
              errorMessage: rpcRes.error.message,
            };
          }
          await supabase
            .from("invoices")
            .delete()
            .eq("booking_ref", item.payload.ref);
          const delRes = await supabase
            .from("bookings")
            .delete()
            .or(`ref.eq.${item.payload.ref},id.eq.${item.payload.id}`);
          if (delRes.error) {
            return {
              ok: false,
              networkError: isLikelyNetworkError(delRes.error),
              errorMessage: delRes.error.message,
            };
          }
        }
        return { ok: true };
      }

      case "toggle_blocked_date": {
        if (item.payload.block) {
          const { error } = await supabase
            .from("blocked_dates")
            .upsert({
              date: item.payload.date,
              reason: "إجازة / مغلق من لوحة التحكم",
            });
          if (error) {
            return {
              ok: false,
              networkError: isLikelyNetworkError(error),
              errorMessage: error.message,
            };
          }
        } else {
          const { error } = await supabase
            .from("blocked_dates")
            .delete()
            .eq("date", item.payload.date);
          if (error) {
            return {
              ok: false,
              networkError: isLikelyNetworkError(error),
              errorMessage: error.message,
            };
          }
        }
        return { ok: true };
      }

      case "update_customer_notes": {
        const { error } = await supabase.rpc("admin_update_customer_notes", {
          p_id: item.payload.id,
          p_notes: item.payload.notes,
        });
        if (error) {
          return {
            ok: false,
            networkError: isLikelyNetworkError(error),
            errorMessage: error.message,
          };
        }
        return { ok: true };
      }

      case "delete_invoice": {
        const rpcRes = await supabase.rpc("admin_delete_invoice", {
          p_id: item.payload.idOrNum,
        });
        if (rpcRes.error) {
          if (isLikelyNetworkError(rpcRes.error)) {
            return {
              ok: false,
              networkError: true,
              errorMessage: rpcRes.error.message,
            };
          }
          const delRes = await supabase
            .from("invoices")
            .delete()
            .or(
              `id.eq.${item.payload.idOrNum},invoice_number.eq.${item.payload.idOrNum}`
            );
          if (delRes.error) {
            return {
              ok: false,
              networkError: isLikelyNetworkError(delRes.error),
              errorMessage: delRes.error.message,
            };
          }
        }
        return { ok: true };
      }

      case "delete_customer": {
        const rpcRes = await supabase.rpc("admin_delete_customer", {
          p_id: item.payload.id,
        });
        if (rpcRes.error) {
          if (isLikelyNetworkError(rpcRes.error)) {
            return {
              ok: false,
              networkError: true,
              errorMessage: rpcRes.error.message,
            };
          }
          const delRes = await supabase
            .from("customers")
            .delete()
            .eq("id", item.payload.id);
          if (delRes.error) {
            return {
              ok: false,
              networkError: isLikelyNetworkError(delRes.error),
              errorMessage: delRes.error.message,
            };
          }
        }
        return { ok: true };
      }

      case "add_package": {
        const p = item.payload;
        const { error } = await supabase.from("service_packages").insert({
          id: p.id,
          title: p.title,
          title_en: p.titleEn || "",
          price: p.price,
          deposit_percentage: p.depositPercentage,
          duration: p.duration,
          category: p.category,
          popular: Boolean(p.popular),
          active: p.active,
          description: p.description,
          features: p.features,
          badge: p.badge ?? null,
        });
        if (error) {
          return {
            ok: false,
            networkError: isLikelyNetworkError(error),
            errorMessage: error.message,
          };
        }
        return { ok: true };
      }

      case "update_package": {
        const { error } = await supabase
          .from("service_packages")
          .update(item.payload.dbUpdates)
          .eq("id", item.payload.id);
        if (error) {
          return {
            ok: false,
            networkError: isLikelyNetworkError(error),
            errorMessage: error.message,
          };
        }
        return { ok: true };
      }

      case "toggle_package_active": {
        const { error } = await supabase
          .from("service_packages")
          .update({ active: item.payload.active })
          .eq("id", item.payload.id);
        if (error) {
          return {
            ok: false,
            networkError: isLikelyNetworkError(error),
            errorMessage: error.message,
          };
        }
        return { ok: true };
      }

      case "delete_package": {
        const { error } = await supabase
          .from("service_packages")
          .delete()
          .eq("id", item.payload.id);
        if (error) {
          if (isLikelyNetworkError(error)) {
            return {
              ok: false,
              networkError: true,
              errorMessage: error.message,
            };
          }
          await supabase
            .from("service_packages")
            .update({ active: false })
            .eq("id", item.payload.id);
        }
        return { ok: true };
      }
    }
  } catch (err) {
    return {
      ok: false,
      networkError: isLikelyNetworkError(err),
      errorMessage: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function replayOfflineQueue(
  supabase: SupabaseClient
): Promise<{ synced: number; remaining: number; failed: number }> {
  const queue = getOfflineQueue();
  if (queue.length === 0) {
    return { synced: 0, remaining: 0, failed: 0 };
  }

  if (!isBrowserOnline()) {
    return { synced: 0, remaining: queue.length, failed: 0 };
  }

  let synced = 0;
  let failed = 0;
  const remaining: OfflineMutation[] = [];

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    const result = await executeMutation(supabase, item);

    if (result.ok) {
      synced += 1;
    } else if (result.networkError) {
      // Stop replaying and keep this + all subsequent mutations in order
      remaining.push(...queue.slice(i));
      break;
    } else {
      // Non-network permanent failure (e.g. RLS or constraint) -> drop so queue doesn't wedge
      failed += 1;
    }
  }

  saveOfflineQueue(remaining);

  if (synced > 0 && typeof window !== "undefined") {
    try {
      localStorage.setItem(LAST_SYNCED_KEY, new Date().toISOString());
    } catch {
      // ignore
    }
  }

  return { synced, remaining: remaining.length, failed };
}
