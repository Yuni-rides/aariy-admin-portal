import { Category } from "@/features/categories/categories.types";
import { getCategoryPath } from "@/features/categories/categories.helpers";
import { CommissionRule, CommissionTarget, Dated, TaxBase, TaxRate } from "./tiers.types";

export const taxBaseMap: Record<TaxBase, { name: string; hint: string }> = {
  COMMISSION: { name: "Tax on commission", hint: "Taken from the vendor's payout" },
  PRODUCT: { name: "Tax on products", hint: "Added to what the customer pays" },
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

/** Day before a YYYY-MM-DD date, for ending the rate a new one replaces. */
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

const appliesOn = (r: Dated, date: string) =>
  r.effectiveFrom <= date && (!r.effectiveTo || r.effectiveTo >= date);

/** The rate that applies today. */
export const currentRate = <T extends Dated>(list: T[], date = todayIso()) =>
  list.find((r) => appliesOn(r, date)) ?? null;

/** The change waiting for its start date, if any. */
export const plannedRate = <T extends Dated>(list: T[], date = todayIso()) =>
  list.find((r) => r.effectiveFrom > date) ?? null;

/**
 * Start `next` on its date. The rate before it ends the day before, and any change
 * planned for the same day or later is replaced.
 */
export function startRate<T extends Dated>(list: T[], same: (r: T) => boolean, next: T): T[] {
  const kept = list
    .filter((r) => !same(r) || r.effectiveFrom < next.effectiveFrom)
    .map((r) =>
      same(r) && (!r.effectiveTo || r.effectiveTo >= next.effectiveFrom)
        ? { ...r, effectiveTo: dayBefore(next.effectiveFrom) }
        : r,
    );
  return [next, ...kept];
}

/** Drop a planned change; the rate it was going to replace carries on. */
export function cancelPlanned<T extends Dated>(list: T[], planned: T, same: (r: T) => boolean): T[] {
  const lastDay = dayBefore(planned.effectiveFrom);
  return list
    .filter((r) => r.id !== planned.id)
    .map((r) => (same(r) && r.effectiveTo === lastDay ? { ...r, effectiveTo: null } : r));
}

export const targetKey = (t: CommissionTarget) =>
  t.scope === "DEFAULT" ? "DEFAULT" : `${t.scope}:${t.scope === "SELLER" ? t.sellerId : t.categoryId}`;

export const targetName = (t: CommissionTarget) =>
  t.scope === "DEFAULT" ? "Default commission" : (t.scope === "SELLER" ? t.sellerName : t.categoryName) ?? "—";

/** Sellers and categories with their own rate today or planned, sellers first. */
export function ownRates(rules: CommissionRule[]) {
  const groups = new Map<string, CommissionRule[]>();
  rules.forEach((r) => {
    if (r.scope !== "DEFAULT") groups.set(targetKey(r), [...(groups.get(targetKey(r)) ?? []), r]);
  });
  return Array.from(groups.entries())
    .map(([key, list]) => ({ key, target: list[0], current: currentRate(list), planned: plannedRate(list) }))
    .filter((g) => g.current || g.planned)
    .sort((a, b) => b.target.scope.localeCompare(a.target.scope) || targetName(a.target).localeCompare(targetName(b.target)));
}

/**
 * The commission rate for a suborder on `onDate`.
 * A category rate also covers its sub-categories; the deepest match wins.
 */
export function resolveCommission(
  rules: CommissionRule[],
  categories: Category[],
  sellerId: string | null,
  categoryId: string | null,
  onDate = todayIso(),
): CommissionRule | null {
  const live = rules.filter((r) => appliesOn(r, onDate));
  if (sellerId) {
    const seller = live.find((r) => r.scope === "SELLER" && r.sellerId === sellerId);
    if (seller) return seller;
  }
  if (categoryId) {
    const path = getCategoryPath(categories, categoryId).map((c) => c.id).reverse();
    for (const id of path) {
      const cat = live.find((r) => r.scope === "CATEGORY" && r.categoryId === id);
      if (cat) return cat;
    }
  }
  return live.find((r) => r.scope === "DEFAULT") ?? null;
}

export const taxRates = (rates: TaxRate[], base: TaxBase) => rates.filter((r) => r.base === base);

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
