import type { StatusTone } from "@/components/ui/StatusBadge";
import { Category } from "@/features/categories/categories.types";
import { getCategoryPath, toFlatList } from "@/features/categories/categories.helpers";
import {
  ApiRule,
  CommissionRule,
  CommissionScope,
  CommissionTarget,
  Dated,
  RateChange,
  Ref,
  RuleStatus,
  TaxBase,
  TaxRate,
} from "./tiers.types";

export const taxBaseMap: Record<TaxBase, { name: string; hint: string }> = {
  COMMISSION: { name: "Tax on commission", hint: "Taken from the vendor's payout" },
  GOODS: { name: "Tax on products", hint: "Added to what the customer pays" },
};

export const scopeLabelMap: Record<CommissionScope, string> = {
  DEFAULT: "Default",
  SELLER: "Vendor",
  BRAND: "Brand",
  CATEGORY: "Category",
};

export const ruleStatusMap: Record<RuleStatus, { label: string; tone: StatusTone }> = {
  PENDING_APPROVAL: { label: "Waiting", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
  RETIRED: { label: "Cancelled", tone: "neutral" },
};

export const formatRate = (bps: number) =>
  `${(bps / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}%`;

/** "12.5" -> 1250; returns null for anything that isn't a valid 0–100 percentage. */
export function parseRate(value: string): number | null {
  const v = value.trim();
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(v)) return null;
  const n = Number(v);
  return n >= 0 && n <= 100 ? Math.round(n * 100) : null;
}

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Day before a YYYY-MM-DD date. */
export const dayBefore = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

export const formatDay = (iso?: string | null) =>
  iso
    ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-PK", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";

const appliesAt = (r: Dated, at: number) => r.startsAt <= at && (r.endsAt === null || r.endsAt > at);

/** The rate that applies now. */
export const currentRate = <T extends Dated>(list: T[], at = Date.now()) =>
  list.find((r) => appliesAt(r, at)) ?? null;

/** The next change waiting for its start date, if any. */
export const plannedRate = <T extends Dated>(list: T[], at = Date.now()) =>
  list.filter((r) => r.startsAt > at).sort((a, b) => a.startsAt - b.startsAt)[0] ?? null;

export const targetKey = (t: CommissionTarget) => `${t.scope}:${t.subject?.id ?? ""}`;

export const targetName = (t: CommissionTarget) =>
  t.scope === "DEFAULT" ? "Default commission" : t.subject?.name ?? "—";

export type RateGroup<T extends Dated> = { key: string; target: T; current: T | null; planned: T | null };

/** One entry per key that has a rate now or planned. */
function groupRates<T extends Dated>(list: T[], keyOf: (r: T) => string): RateGroup<T>[] {
  const groups = new Map<string, T[]>();
  list.forEach((r) => groups.set(keyOf(r), [...(groups.get(keyOf(r)) ?? []), r]));
  return Array.from(groups, ([key, rates]) => ({
    key,
    target: rates[0],
    current: currentRate(rates),
    planned: plannedRate(rates),
  })).filter((g) => g.current || g.planned);
}

const SCOPE_ORDER: Record<CommissionScope, number> = { DEFAULT: 0, SELLER: 1, BRAND: 2, CATEGORY: 3 };

/** Vendors, brands and categories with their own rate now or planned, vendors first. */
export const ownRates = (rules: CommissionRule[]) =>
  groupRates(rules.filter((r) => r.scope !== "DEFAULT"), targetKey).sort(
    (a, b) =>
      SCOPE_ORDER[a.target.scope] - SCOPE_ORDER[b.target.scope] ||
      targetName(a.target).localeCompare(targetName(b.target)),
  );

/** The general rates of one tax: for every vendor, or for `vendorId` only. */
export const taxRates = (rates: TaxRate[], base: TaxBase, vendorId: string | null = null) =>
  rates.filter((r) => r.base === base && !r.limited && (r.vendor?.id ?? null) === vendorId);

/** Vendors with their own rate of one tax, A to Z. */
export const vendorTaxRates = (rates: TaxRate[], base: TaxBase) =>
  groupRates(
    rates.filter((r) => r.base === base && !r.limited && r.vendor),
    (r) => r.vendor!.id,
  ).sort((a, b) => a.target.vendor!.name.localeCompare(b.target.vendor!.name));

/** What one vendor pays now: their own rate, else the one for every vendor. */
export const resolveTax = (rates: TaxRate[], base: TaxBase, vendorId: string | null): number => {
  const own = vendorId ? currentRate(taxRates(rates, base, vendorId)) : null;
  return (own ?? currentRate(taxRates(rates, base)))?.rateBps ?? 0;
};

/**
 * The commission rate for one item now. A category rate also covers its sub-categories; the
 * deepest match wins. Brand rates need the item's brand, so they are left out here.
 */
export function resolveCommission(
  rules: CommissionRule[],
  categories: Category[],
  sellerId: string | null,
  categoryId: string | null,
  at = Date.now(),
): CommissionRule | null {
  const live = rules.filter((r) => appliesAt(r, at));
  if (sellerId) {
    const seller = live.find((r) => r.scope === "SELLER" && r.subject?.id === sellerId);
    if (seller) return seller;
  }
  if (categoryId) {
    const path = getCategoryPath(toFlatList(categories), categoryId).map((c) => c.id).reverse();
    for (const id of path) {
      const cat = live.find((r) => r.scope === "CATEGORY" && r.subject?.id === id);
      if (cat) return cat;
    }
  }
  return live.find((r) => r.scope === "DEFAULT") ?? null;
}

/** One item's money, in whole rupees. */
export function payoutExample(price: number, commissionBps: number, taxOnCommissionBps: number, taxOnProductBps: number) {
  const part = (amount: number, bps: number) => Math.round((amount * bps) / 10_000);
  const commission = part(price, commissionBps);
  const commissionTax = part(commission, taxOnCommissionBps);
  const productTax = part(price, taxOnProductBps);
  return {
    commission,
    commissionTax,
    productTax,
    customerPays: price + productTax,
    vendorGets: price - commission - commissionTax,
  };
}

/* ---------------- from the API ---------------- */

const toDated = (r: ApiRule): Dated => ({
  id: r.id,
  rateBps: r.rateBps,
  effectiveFrom: r.startsOn,
  effectiveTo: r.endsOn,
  startsAt: Date.parse(r.effectiveFrom),
  endsAt: r.effectiveTo ? Date.parse(r.effectiveTo) : null,
});

const refOf = (r?: Ref | null): Ref | null => (r ? { id: r.id, name: r.name } : null);

export const toCommissionRule = (r: ApiRule): CommissionRule => ({
  ...toDated(r),
  scope: r.scope ?? "DEFAULT",
  subject: refOf(r.seller ?? r.brand ?? r.category),
});

export const toTaxRate = (r: ApiRule): TaxRate => ({
  ...toDated(r),
  base: r.base === "COMMISSION" ? "COMMISSION" : "GOODS",
  vendor: refOf(r.seller),
  name: r.name ?? "Tax",
  limited: !!(r.region || r.sellerTaxStatus || r.businessTypeCode) || !(r.base! in taxBaseMap),
});

/** "Maria B: commission 10%", "Tax on products for Maria B: off". */
export function ruleText(r: ApiRule): string {
  if (r.scope) return `${targetName(toCommissionRule(r))}: ${formatRate(r.rateBps)}`;
  const who = r.seller ? ` for ${r.seller.name}` : "";
  return `${r.name ?? "Tax"}${who}: ${r.rateBps ? formatRate(r.rateBps) : "off"}`;
}

export const toRateChange = (r: ApiRule): RateChange => ({
  id: r.id,
  at: r.createdAt,
  by: r.createdBy.name,
  text: `${ruleText(r)} from ${formatDay(r.startsOn)}${r.endsOn ? ` to ${formatDay(r.endsOn)}` : ""}`,
  status: r.status,
});
