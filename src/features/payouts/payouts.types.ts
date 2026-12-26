/** A bank transfer Aariy made to a vendor. */
export type VendorTransfer = {
  id: string;
  amount: number;
  /** Bank transaction / IBFT reference, used to match the bank statement. */
  reference: string;
  paidOn: string;
  /** Last 4 of the account it was sent to, kept so a later bank change is visible. */
  accountLast4: string;
  note: string | null;
  recordedBy: string;
};

export type PayoutBlock = "SELLER_SUSPENDED" | "TAX_ID_MISSING" | "BANK_NOT_VERIFIED";

export type PayoutBank = { bankName: string; accountTitle: string; last4: string };

/** What a vendor earned and is owed, in PKR. The API works it out. */
export type VendorPayout = {
  sellerId: string;
  sellerName: string;
  /** Item value of delivered orders. */
  grossSales: number;
  refunds: number;
  commission: number;
  serviceFee: number;
  tax: number;
  paid: number;
  /** What Aariy still owes. Below 0 = refunds came after the vendor was paid. */
  balance: number;
  /** Item value of orders not delivered yet (not payable). */
  inProgress: number;
  /** Empty = the vendor can be paid. */
  blockedBy: PayoutBlock[];
  /** The verified account. */
  bank: PayoutBank | null;
  /** Newest first. */
  transfers: VendorTransfer[];
};

export type VendorPayoutQuery = { page: number; limit: number; search?: string; owedOnly?: boolean };
export type VendorPayoutPage = { vendors: VendorPayout[]; total: number; owedCount: number };

export type RecordTransferDto = { amount: number; reference: string; paidOn: string; note?: string };

/** A finished month, e.g. { year: 2026, month: 11 }. */
export type StatementMonth = { year: number; month: number };

export type VendorStatement = {
  id: string;
  sellerName: string;
  status: "DRAFT" | "IN_REVIEW" | "ON_HOLD" | "ISSUED" | "SUPERSEDED";
  grossSales: number;
  refunds: number;
  commission: number;
  serviceFee: number;
  tax: number;
  netPayout: number;
  issuedAt: string | null;
};

export type StatementPage = { statements: VendorStatement[]; total: number };
