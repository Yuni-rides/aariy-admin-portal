// TEMPORARY: sample plans and vendors until the plans API is ready.
// Delete this file once plans.store.ts calls the API.
// Dates are relative to today so every status stays visible.
import { addDays, monthEnd, PORTAL_MODULES } from "./plans.helpers";
import { todayIso } from "./tiers.helpers";
import { PaymentMethod, Plan, PlanId, VendorPlan } from "./plans.types";

const ALL_MODULES = PORTAL_MODULES.map((m) => m.key);

export const PLANS_MOCK: Plan[] = [
  {
    id: "FREE",
    name: "Free",
    price: 0,
    description: "Vendor runs everything alone",
    access: ALL_MODULES.filter((k) => k !== "team"),
    services: [],
  },
  {
    id: "SILVER",
    name: "Silver",
    price: 10000,
    description: "Aariy helps with products",
    access: ALL_MODULES,
    services: ["Product shoot", "Product upload", "Designer edit"],
  },
  {
    id: "GOLD",
    name: "Gold",
    price: 15000,
    description: "Aariy also handles orders",
    access: ALL_MODULES,
    services: ["Everything in Silver", "Order management", "CSR member", "Store handling"],
  },
  {
    id: "PLATINUM",
    name: "Platinum",
    price: 20000,
    description: "Full service with promotion",
    access: ALL_MODULES,
    services: ["Everything in Gold", "Main banner promotion"],
  },
];

/** A paid vendor whose current month started `startedDaysAgo` days ago. */
const paid = (
  vendorId: string,
  vendorName: string,
  planId: Exclude<PlanId, "FREE">,
  startedDaysAgo: number,
  method: PaymentMethod,
  reference?: string,
): VendorPlan => {
  const periodStart = addDays(todayIso(), -startedDaysAgo);
  const periodEnd = monthEnd(periodStart);
  return {
    vendorId,
    vendorName,
    planId,
    periodStart,
    periodEnd,
    payments: [
      {
        id: `pay-${vendorId}-1`,
        planId,
        amount: PLANS_MOCK.find((p) => p.id === planId)!.price,
        method,
        reference,
        paidOn: periodStart,
        periodStart,
        periodEnd,
      },
    ],
  };
};

const free = (vendorId: string, vendorName: string): VendorPlan => ({
  vendorId,
  vendorName,
  planId: "FREE",
  periodStart: null,
  periodEnd: null,
  payments: [],
});

export const VENDOR_PLANS_MOCK: VendorPlan[] = [
  paid("v-1", "Sample Vendor 1", "GOLD", 36, "BANK_TRANSFER", "TRX-1001"),
  paid("v-2", "Sample Vendor 2", "SILVER", 32, "CASH"),
  paid("v-3", "Sample Vendor 3", "PLATINUM", 27, "BANK_TRANSFER", "TRX-1003"),
  paid("v-4", "Sample Vendor 4", "GOLD", 12, "MOBILE_WALLET", "TRX-1004"),
  paid("v-5", "Sample Vendor 5", "SILVER", 5, "BANK_TRANSFER", "TRX-1005"),
  paid("v-6", "Sample Vendor 6", "PLATINUM", 2, "BANK_TRANSFER", "TRX-1006"),
  free("v-7", "Sample Vendor 7"),
  free("v-8", "Sample Vendor 8"),
];
