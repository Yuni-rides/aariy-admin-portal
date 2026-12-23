// TEMPORARY: sample rates until the commission API is ready.
// Delete this file once tiers.store.ts calls the API. Real rates come from finance.
import { CommissionRule, RateChange } from "./tiers.types";

export const COMMISSION_RULES_MOCK: CommissionRule[] = [
  { id: "cr-default", scope: "DEFAULT", rateBps: 1500, effectiveFrom: "2026-07-01" },
  {
    id: "cr-cat-makeup",
    scope: "CATEGORY",
    categoryId: "makeup",
    categoryName: "Makeup",
    rateBps: 1800,
    effectiveFrom: "2026-10-01",
  },
  {
    id: "cr-seller-maria",
    scope: "SELLER",
    sellerId: "maria-b",
    sellerName: "Maria B",
    rateBps: 1000,
    effectiveFrom: "2026-09-01",
  },
];

export const RATE_CHANGES_MOCK: RateChange[] = [
  { id: "ch-3", at: "2026-09-28T10:00:00Z", by: "Test Admin", text: "Makeup: 18% from 1 Oct 2026" },
  { id: "ch-2", at: "2026-08-26T10:00:00Z", by: "Test Admin", text: "Maria B: 10% from 1 Sept 2026" },
  { id: "ch-1", at: "2026-06-21T09:00:00Z", by: "Test Admin", text: "Default commission: 15% from 1 Jul 2026" },
];
