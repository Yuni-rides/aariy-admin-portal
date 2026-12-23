export type PlanId = "FREE" | "SILVER" | "GOLD" | "PLATINUM";

/** Screens in the vendor's (seller) portal. Same order as its sidebar. */
export type PortalModuleKey =
  | "dashboard"
  | "orders"
  | "products"
  | "collections"
  | "stock"
  | "returns"
  | "statements"
  | "team"
  | "brand_profile";

export type Plan = {
  id: PlanId;
  name: string;
  /** PKR per month. */
  price: number;
  description: string;
  /** Portal screens vendors on this plan can open. */
  access: PortalModuleKey[];
  /** What the Aariy team does for them. Arranged by hand, so this is only a list to read. */
  services: string[];
};

export type PaymentMethod = "BANK_TRANSFER" | "MOBILE_WALLET" | "CASH";

export type PlanPayment = {
  id: string;
  planId: PlanId;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  /** YYYY-MM-DD */
  paidOn: string;
  periodStart: string;
  periodEnd: string;
};

export type VendorPlan = {
  vendorId: string;
  vendorName: string;
  planId: PlanId;
  /** Current paid month, both days included. Null on Free. */
  periodStart: string | null;
  periodEnd: string | null;
  /** Newest first. */
  payments: PlanPayment[];
};

export type VendorPlanStatus = "FREE" | "ACTIVE" | "EXPIRING" | "EXPIRED";

export type RecordPaymentDto = {
  planId: PlanId;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  paidOn: string;
};

export type SavePlanDto = Pick<Plan, "price" | "description" | "access" | "services">;
