"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaContextType {
  isStandalone: boolean;
  isIOS: boolean;
  canPromptInstall: boolean;
  swRegistered: boolean;
  offlineReady: boolean;
  isCachingOffline: boolean;
  showIosInstallGuide: boolean;
  setShowIosInstallGuide: (open: boolean) => void;
  triggerInstall: () => Promise<"accepted" | "dismissed" | "ios-guide" | "unavailable">;
  cacheAdminForOffline: (showToast?: boolean) => void;
}

const PwaContext = createContext<PwaContextType | null>(null);

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [swRegistered, setSwRegistered] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [isCachingOffline, setIsCachingOffline] = useState(false);
  const [showIosInstallGuide, setShowIosInstallGuide] = useState(false);
  const hasAutoPrecachedRef = useRef(false);
  const showPrecacheToastRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standaloneMatch =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(Boolean(standaloneMatch));

    const ua = window.navigator.userAgent || "";
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (window.navigator.platform === "MacIntel" &&
        window.navigator.maxTouchPoints > 1);
    setIsIOS(iosDevice);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      toast.success("تم تثبيت تطبيق لوحة التحكم على جهازكِ بنجاح ✨");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    // In development, unregister any stale Service Workers & clear caches so HMR/edits never cause hydration mismatches
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV !== "production") {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => void r.unregister());
        });
        if ("caches" in window) {
          caches.keys().then((keys) => {
            keys
              .filter((k) => k.startsWith("amani-"))
              .forEach((k) => void caches.delete(k));
          });
        }
        return () => {
          window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
          window.removeEventListener("appinstalled", handleAppInstalled);
        };
      }

      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          setSwRegistered(true);
          if (reg.waiting) {
            reg.waiting.postMessage({ type: "SKIP_WAITING" });
          }
        })
        .catch(() => {
          setSwRegistered(false);
        });

      const handleSwMessage = (event: MessageEvent) => {
        if (event.data?.type === "PRECACHE_COMPLETE") {
          setIsCachingOffline(false);
          setOfflineReady(true);
          try {
            localStorage.setItem(
              "amani_sw_precached_at_v2",
              String(Date.now())
            );
          } catch {}
          if (showPrecacheToastRef.current) {
            showPrecacheToastRef.current = false;
            toast.success(
              "تم تجهيز لوحة التحكم للعمل بدون إنترنت بنجاح ✨"
            );
          }
        }
      };

      navigator.serviceWorker.addEventListener("message", handleSwMessage);
      return () => {
        window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
        window.removeEventListener("appinstalled", handleAppInstalled);
        navigator.serviceWorker.removeEventListener("message", handleSwMessage);
      };
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const cacheAdminForOffline = useCallback((showToast = false) => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      navigator.onLine === false
    ) {
      if (showToast) {
        toast.info("اتصلي بالإنترنت مرة واحدة لتحديث الصفحات المحفوظة.");
      }
      return;
    }

    showPrecacheToastRef.current = showToast;
    setIsCachingOffline(true);

    navigator.serviceWorker.ready
      .then((reg) => {
        const worker = reg.active || navigator.serviceWorker.controller;
        if (worker) {
          worker.postMessage({ type: "PRECACHE_ADMIN_ROUTES" });
        } else {
          setIsCachingOffline(false);
        }
      })
      .catch(() => {
        setIsCachingOffline(false);
      });
  }, []);

  // Automatically pre-cache authenticated admin routes in the background when idle
  // (at most once every 12 hours, so initial page load is never slowed down)
  useEffect(() => {
    if (
      !swRegistered ||
      !pathname.startsWith("/admin") ||
      pathname === "/admin/login" ||
      hasAutoPrecachedRef.current ||
      typeof navigator === "undefined" ||
      navigator.onLine === false
    ) {
      return;
    }

    try {
      const last = Number(localStorage.getItem("amani_sw_precached_at_v2") || "0");
      const twelveHoursMs = 12 * 60 * 60 * 1000;
      if (last && Date.now() - last < twelveHoursMs) {
        hasAutoPrecachedRef.current = true;
        setOfflineReady(true);
        return;
      }
    } catch {}

    hasAutoPrecachedRef.current = true;
    const timer = window.setTimeout(() => {
      cacheAdminForOffline(false);
    }, 4000);

    return () => window.clearTimeout(timer);
  }, [swRegistered, pathname, cacheAdminForOffline]);

  const triggerInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return choice.outcome;
    }

    if (isIOS && !isStandalone) {
      setShowIosInstallGuide(true);
      return "ios-guide" as const;
    }

    setShowIosInstallGuide(true);
    return "unavailable" as const;
  }, [deferredPrompt, isIOS, isStandalone]);

  return (
    <PwaContext.Provider
      value={{
        isStandalone,
        isIOS,
        canPromptInstall: Boolean(deferredPrompt),
        swRegistered,
        offlineReady,
        isCachingOffline,
        showIosInstallGuide,
        setShowIosInstallGuide,
        triggerInstall,
        cacheAdminForOffline,
      }}
    >
      {children}
    </PwaContext.Provider>
  );
}

const DEFAULT_PWA_CONTEXT: PwaContextType = {
  isStandalone: false,
  isIOS: false,
  canPromptInstall: false,
  swRegistered: false,
  offlineReady: false,
  isCachingOffline: false,
  showIosInstallGuide: false,
  setShowIosInstallGuide: () => {},
  triggerInstall: async () => "unavailable",
  cacheAdminForOffline: () => {},
};

export function usePwa() {
  const ctx = useContext(PwaContext);
  return ctx ?? DEFAULT_PWA_CONTEXT;
}
