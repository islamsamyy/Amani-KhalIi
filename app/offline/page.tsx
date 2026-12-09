"use client";

import React from "react";
import Link from "next/link";
import { WifiOff, RefreshCw, ClipboardList, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/providers/language-provider";

export default function OfflinePage() {
  const { t, dir } = useLanguage();

  return (
    <main
      dir={dir}
      className="min-h-screen bg-[#fff8f7] flex items-center justify-center p-6"
    >
      <div className="max-w-md w-full rounded-3xl border border-[#eedfe0] bg-white p-8 text-center shadow-[0_12px_32px_rgba(47,2,13,0.08)] space-y-5">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-[#faeaeb] text-[#4a1521] flex items-center justify-center">
          <WifiOff className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <h1 className="font-serif text-2xl font-bold text-[#2f020d]">
            {t("وضع عدم الاتصال بالإنترنت", "You Are Currently Offline")}
          </h1>
          <p className="text-sm text-[#524345] leading-relaxed">
            {t(
              "يمكنكِ متابعة إدارة الحجوزات والتقويم من الصفحات المحفوظة محلياً، وسيتم مزامنة أي تعديلات تلقائياً فور عودة الإنترنت.",
              "You can continue managing bookings and calendar from your cached pages. Any changes will sync automatically when you reconnect."
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <Link
            href="/admin/bookings"
            className="flex flex-col items-center gap-2 rounded-2xl border border-[#eedfe0] bg-[#fff0f1] p-4 text-xs font-bold text-[#2f020d] hover:border-[#4a1521] transition-colors"
          >
            <ClipboardList className="h-5 w-5 text-[#4a1521]" />
            <span>{t("جدول الحجوزات", "Bookings")}</span>
          </Link>

          <Link
            href="/admin/calendar"
            className="flex flex-col items-center gap-2 rounded-2xl border border-[#eedfe0] bg-[#fff0f1] p-4 text-xs font-bold text-[#2f020d] hover:border-[#4a1521] transition-colors"
          >
            <CalendarDays className="h-5 w-5 text-[#4a1521]" />
            <span>{t("التقويم", "Calendar")}</span>
          </Link>
        </div>

        <Button
          type="button"
          onClick={() => window.location.reload()}
          className="w-full rounded-full bg-[#4a1521] hover:bg-[#2f020d] text-white font-bold h-11 cursor-pointer"
        >
          <RefreshCw className="h-4 w-4 me-2" />
          {t("إعادة المحاولة", "Try Again")}
        </Button>
      </div>
    </main>
  );
}
