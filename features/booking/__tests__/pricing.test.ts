import { describe, it, expect } from "vitest";
import { calculateBookingPricing, formatSar } from "@/features/booking/pricing";

const CATALOG = [
  { id: "addon_hair", price: 350 },
  { id: "addon_facial", price: 250 },
  { id: "addon_lashes", price: 150 },
];

describe("calculateBookingPricing", () => {
  it("calculates standard booking with addons, travel fee, and 30% deposit", () => {
    const res = calculateBookingPricing({
      basePrice: 1000,
      addonIds: ["addon_hair", "addon_facial"],
      addonsCatalog: CATALOG,
      locationType: "CLIENT_HOME",
      areaFee: 150,
      isVipBridal: false,
    });

    expect(res.addonsTotal).toBe(600);
    expect(res.travelFee).toBe(150);
    expect(res.groupDiscount).toBe(0);
    expect(res.grandTotal).toBe(1750);
    expect(res.depositAmount).toBe(525);
    expect(res.remainingAmount).toBe(1225);
    expect(res.depositPercentage).toBe(30);
  });

  it("waives travel fee for VIP bridal and STUDIO locations", () => {
    const vip = calculateBookingPricing({
      basePrice: 2800,
      addonIds: [],
      addonsCatalog: CATALOG,
      locationType: "HOTEL_HALL",
      areaFee: 300,
      isVipBridal: true,
    });
    expect(vip.travelFee).toBe(0);
    expect(vip.grandTotal).toBe(2800);

    const studio = calculateBookingPricing({
      basePrice: 950,
      addonIds: [],
      addonsCatalog: CATALOG,
      locationType: "STUDIO",
      areaFee: 200,
      isVipBridal: false,
    });
    expect(studio.travelFee).toBe(0);
    expect(studio.grandTotal).toBe(950);
  });

  it("applies 10% group discount on addons when companionsCount >= 3", () => {
    const res = calculateBookingPricing({
      basePrice: 2000,
      addonIds: ["addon_hair", "addon_facial", "addon_lashes"],
      addonsCatalog: CATALOG,
      locationType: "CLIENT_HOME",
      areaFee: 0,
      companionsCount: 3,
    });

    expect(res.addonsTotal).toBe(750);
    expect(res.groupDiscount).toBe(75);
    expect(res.grandTotal).toBe(2675);
  });

  it("clamps negative inputs and ignores unknown addon IDs", () => {
    const res = calculateBookingPricing({
      basePrice: -500,
      addonIds: ["unknown_addon"],
      addonsCatalog: CATALOG,
      areaFee: -100,
    });

    expect(res.basePrice).toBe(0);
    expect(res.addonsTotal).toBe(0);
    expect(res.travelFee).toBe(0);
    expect(res.grandTotal).toBe(0);
    expect(res.depositAmount).toBe(0);
    expect(res.remainingAmount).toBe(0);
  });

  it("formats SAR amounts cleanly", () => {
    expect(formatSar(2800)).toContain("ر.س");
  });
});
