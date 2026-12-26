import { DashboardItem } from "./dashboard.types";

export const STAT_CARDS: DashboardItem[] = [
  { key: "ordersToConfirm", label: "Orders to confirm (COD)", href: "/orders", access: "orders.view" },
  { key: "sellersToReview", label: "Sellers awaiting approval", href: "/sellers", access: "sellers.view" },
  { key: "productsToReview", label: "Products to moderate", href: "/products", access: "products.view" },
  { key: "refundsToApprove", label: "Refunds waiting" },
];

export const ATTENTION_ITEMS: DashboardItem[] = [
  { key: "vendorsToPay", label: "Vendors with money owed", href: "/payouts", access: "payouts.view" },
  { key: "planPaymentsDue", label: "Vendor plan payments due", href: "/tiers", access: "tiers.view" },
  { key: "lateDispatch", label: "Orders late to dispatch", href: "/orders", access: "orders.view" },
  { key: "returnsToDecide", label: "Returns to decide" },
  { key: "brandChangesToReview", label: "Brand profile changes to review" },
  { key: "approvalsWaiting", label: "Requests waiting for a second approval" },
];
