/** Who a commission rate is for. The most specific one wins: seller, then category, then default. */
export type CommissionScope = "DEFAULT" | "CATEGORY" | "SELLER";

/** Rates are never overwritten: a change ends the old one and starts a new one on a date. */
export type Dated = {
  id: string;
  /** Basis points: 1250 = 12.5%. */
  rateBps: number;
  /** YYYY-MM-DD, both days included. */
  effectiveFrom: string;
  effectiveTo?: string | null;
};

export type CommissionTarget = {
  scope: CommissionScope;
  sellerId?: string | null;
  sellerName?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
};

export type CommissionRule = Dated & CommissionTarget;

/**
 * COMMISSION: tax on Aariy's commission, taken from the vendor's payout.
 * PRODUCT: tax on the item, added to what the customer pays.
 */
export type TaxBase = "COMMISSION" | "PRODUCT";

/** A rate of 0 means the tax is off from that date. */
export type TaxRate = Dated & { base: TaxBase };

export type RateChange = {
  id: string;
  /** ISO date-time. */
  at: string;
  by: string;
  text: string;
};

export type RateDto = { rateBps: number; effectiveFrom: string };
