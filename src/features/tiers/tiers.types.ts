/** Who a commission rate is for. The most specific one wins: vendor, brand, category, then default. */
export type CommissionScope = "DEFAULT" | "CATEGORY" | "BRAND" | "SELLER";

export type Ref = { id: string; name: string };

/** Rates are never overwritten: a change ends the old one and starts a new one on a date. */
export type Dated = {
  id: string;
  /** Basis points: 1250 = 12.5%. */
  rateBps: number;
  /** YYYY-MM-DD, both days included. */
  effectiveFrom: string;
  effectiveTo: string | null;
  /** The exact window in ms; `endsAt` is the first moment it no longer applies. */
  startsAt: number;
  endsAt: number | null;
};

export type CommissionTarget = {
  scope: CommissionScope;
  /** The vendor, category or brand; null for the default. */
  subject: Ref | null;
};

export type CommissionRule = Dated & CommissionTarget;

/**
 * COMMISSION: tax on Aariy's commission, taken from the vendor's payout.
 * GOODS: tax on the item, added to what the customer pays.
 */
export type TaxBase = "COMMISSION" | "GOODS";

/** `vendor` null = every vendor. A rate of 0 means no tax from that date. */
export type TaxRate = Dated & {
  base: TaxBase;
  vendor: Ref | null;
  name: string;
  /** Only for one region, tax status or business type, so it is not the general rate. */
  limited: boolean;
};

export type RuleKind = "commission" | "tax";

export type RuleStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "RETIRED";

/** A change a second person has to approve. */
export type PendingChange = {
  approvalId: string;
  kind: RuleKind;
  ruleId: string;
  /** START a new rate, or END a running one. */
  action: "START" | "END";
  text: string;
  by: Ref;
  at: string;
};

export type RateChange = {
  id: string;
  /** ISO date-time. */
  at: string;
  by: string;
  text: string;
  status: RuleStatus;
};

export type RateDto = { rateBps: number; effectiveFrom: string };

/** A rule as GET /admin/rules/commission and /tax send it. */
export type ApiRule = {
  id: string;
  market: string;
  scope?: CommissionScope;
  base?: string;
  name?: string;
  rateBps: number;
  status: RuleStatus;
  startsOn: string;
  endsOn: string | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  seller: Ref | null;
  category?: Ref | null;
  brand?: Ref | null;
  region?: Ref | null;
  sellerTaxStatus?: string | null;
  businessTypeCode?: string | null;
  createdBy: Ref;
  createdAt: string;
  pendingApproval: { id: string; action: "START" | "END"; requestedBy: Ref; requestedAt: string } | null;
};

export type Result = { success: boolean; message: string };
