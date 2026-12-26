/** GET /admin/dashboard. Each count uses the same filter as its list page. */
export type DashboardCounts = {
  ordersToConfirm: number;
  sellersToReview: number;
  productsToReview: number;
  refundsToApprove: number;
  lateDispatch: number;
  returnsToDecide: number;
  brandChangesToReview: number;
  approvalsWaiting: number;
  planPaymentsDue: number;
  vendorsToPay: number;
};

export type DashboardItem = {
  key: keyof DashboardCounts;
  label: string;
  /** The page that shows them, when there is one. */
  href?: string;
  /** Access needed to open that page. */
  access?: string;
};
