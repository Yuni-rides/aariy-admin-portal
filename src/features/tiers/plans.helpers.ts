import type { StatusTone } from "@/components/ui/StatusBadge";
import { dayBefore, todayIso } from "./tiers.helpers";
import {
  PaymentMethod,
  PlanId,
  PortalModuleKey,
  VendorPlan,
  VendorPlanStatus,
} from "./plans.types";

export const PORTAL_MODULES: { key: PortalModuleKey; name: string }[] = [
  { key: "dashboard", name: "Dashboard" },
  { key: "orders", name: "Orders" },
  { key: "products", name: "Products" },
  { key: "collections", name: "Collections" },
  { key: "stock", name: "Stock" },
  { key: "returns", name: "Returns" },
  { key: "statements", name: "Statements" },
  { key: "team", name: "Team" },
  { key: "brand_profile", name: "Brand profile" },
];

/** Vendors land here after login, so no plan can turn it off. */
export const ALWAYS_ON: PortalModuleKey = "dashboard";

/** Collections sits inside Products: it needs Products, and goes when Products goes. */
export function toggleAccess(access: PortalModuleKey[], key: PortalModuleKey): PortalModuleKey[] {
  const next = new Set(access);
  if (next.has(key)) {
    next.delete(key);
    if (key === "products") next.delete("collections");
  } else {
    next.add(key);
    if (key === "collections") next.add("products");
  }
  return PORTAL_MODULES.map((m) => m.key).filter((k) => next.has(k));
}

/** Vendors this close to their last paid day show as "Ending soon". */
export const EXPIRING_DAYS = 7;

export const paymentMethodLabelMap: Record<PaymentMethod, string> = {
  BANK_TRANSFER: "Bank transfer",
  MOBILE_WALLET: "JazzCash / Easypaisa",
  CASH: "Cash",
};

export const formatPkr = (amount: number) => `Rs ${amount.toLocaleString("en-PK")}`;

export const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Last paid day of a month that starts on `start`: 15 Jan -> 14 Feb, 31 Jan -> 27/28 Feb. */
export const monthEnd = (start: string) => {
  const [y, m, day] = start.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const next = new Date(Date.UTC(y, m, Math.min(day, lastDay)));
  return dayBefore(next.toISOString().slice(0, 10));
};

/** 0 = today is the last paid day; negative = already over. */
export const daysLeft = (periodEnd: string, today = todayIso()) =>
  Math.round((Date.parse(`${periodEnd}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);

export function vendorPlanStatus(v: VendorPlan, today = todayIso()): VendorPlanStatus {
  if (v.planId === "FREE" || !v.periodEnd) return "FREE";
  const left = daysLeft(v.periodEnd, today);
  if (left < 0) return "EXPIRED";
  return left <= EXPIRING_DAYS ? "EXPIRING" : "ACTIVE";
}

export const vendorPlanStatusMap: Record<VendorPlanStatus, { label: string; tone: StatusTone }> = {
  EXPIRED: { label: "Payment due", tone: "danger" },
  EXPIRING: { label: "Ending soon", tone: "warning" },
  ACTIVE: { label: "Active", tone: "success" },
  FREE: { label: "Free", tone: "neutral" },
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function daysLeftText(periodEnd: string) {
  const left = daysLeft(periodEnd);
  if (left < 0) return `Ended ${plural(-left, "day")} ago`;
  if (left === 0) return "Last day today";
  return `${plural(left, "day")} left`;
}

/** Vendors who need a payment come first. */
const STATUS_ORDER: Record<VendorPlanStatus, number> = { EXPIRED: 0, EXPIRING: 1, ACTIVE: 2, FREE: 3 };
export const sortVendorPlans = (list: VendorPlan[]) =>
  [...list].sort(
    (a, b) =>
      STATUS_ORDER[vendorPlanStatus(a)] - STATUS_ORDER[vendorPlanStatus(b)] ||
      (a.periodEnd ?? "").localeCompare(b.periodEnd ?? "") ||
      a.vendorName.localeCompare(b.vendorName),
  );

/** The plan whose access applies today: once the paid month is over, that is Free. */
export const currentPlanId = (v: VendorPlan): PlanId => (vendorPlanStatus(v) === "EXPIRED" ? "FREE" : v.planId);

export const vendorsText = (n: number) => plural(n, "vendor");

/**
 * The month a new payment covers. Same plan and still active: it follows the current month,
 * so paying early loses no days. New plan or expired: it starts today.
 */
export function nextPeriod(v: VendorPlan, planId: PlanId) {
  const running = !!v.periodEnd && daysLeft(v.periodEnd) >= 0;
  const start = running && v.planId === planId ? addDays(v.periodEnd!, 1) : todayIso();
  return { start, end: monthEnd(start) };
}

/** "10,000" -> 10000; null unless it is a whole amount above 0. */
export function parseAmount(value: string): number | null {
  const v = value.replace(/,/g, "").trim();
  if (!/^\d{1,8}$/.test(v)) return null;
  const n = Number(v);
  return n > 0 ? n : null;
}
