import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/admin",
    name: "أماني خليل — لوحة إدارة الحجوزات",
    short_name: "أماني | الإدارة",
    description:
      "تطبيق لوحة التحكم لإدارة حجوزات ومواعيد خبيرة التجميل أماني خليل مع دعم العمل بدون إنترنت.",
    start_url: "/admin?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait-primary",
    dir: "rtl",
    lang: "ar",
    background_color: "#fff8f7",
    theme_color: "#4a1521",
    categories: ["business", "productivity", "lifestyle"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "جدول الحجوزات",
        short_name: "الحجوزات",
        description: "عرض وتحديث حالات الحجوزات والمواعيد",
        url: "/admin/bookings",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "تقويم الزفاف والأجندة",
        short_name: "التقويم",
        description: "إدارة المواعيد والأيام المغلقة",
        url: "/admin/calendar",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "سجل العميلات",
        short_name: "العميلات",
        description: "الوصول السريع لملفات وملاحظات العميلات",
        url: "/admin/customers",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
