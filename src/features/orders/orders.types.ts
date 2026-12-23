// export type OrderStatus =
//   | "PENDING_CONFIRMATION"
//   | "CONFIRMED"
//   | "PARTIALLY_CANCELLED"
//   | "CANCELLED"
//   | "COMPLETED";

// /** One parcel per seller; each is picked up from that seller separately. */
// export type SuborderStatus =
//   | "AWAITING_CONFIRMATION"
//   | "NEW"
//   | "ACCEPTED"
//   | "READY_FOR_PICKUP"
//   | "PICKED_UP"
//   | "DELIVERED"
//   | "REJECTED"
//   | "CANCELLED"
//   | "DELIVERY_FAILED";

// export type PaymentMethod = "COD" | "CARD";
// export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

// export type ConfirmationOutcome =
//   | "CONFIRMED"
//   | "NO_ANSWER"
//   | "WRONG_NUMBER"
//   | "CUSTOMER_DECLINED"
//   | "CALLBACK_REQUESTED";

// export type CancelledBy = "CSR" | "SELLER" | "ADMIN" | "SYSTEM";


// export type OrderItem = {
//   id: string;
//   name: string;
//   sku: string;
//   size?: string;
//   qty: number;
//   unitPrice: number;
// };

// export type Shipment = {
//   courier: string;
//   trackingNo: string;
//   status:
//     | "PENDING_PICKUP"
//     | "PICKED_UP"
//     | "IN_TRANSIT"
//     | "OUT_FOR_DELIVERY"
//     | "DELIVERED"
//     | "FAILED"
//     | "RETURNED_TO_SELLER";
// };

// export type Suborder = {
//   id: string;
//   sellerId: string;
//   sellerName: string;
//   status: SuborderStatus;
//   items: OrderItem[];
//   subtotal: number;
//   shipping: number;
//   /** COD amount the courier collects for this parcel. */
//   total: number;
//   dispatchBy?: string | null;
//   shipment?: Shipment | null;
//   cancelledBy?: CancelledBy | null;
//   cancelReason?: string | null;
// };

// export type ConfirmationCall = {
//   id: string;
//   outcome: ConfirmationOutcome;
//   note?: string | null;
//   csrName: string;
//   calledAt: string;
// };

// export type OrderEvent = {
//   id: string;
//   label: string;
//   actor: string;
//   reason?: string | null;
//   createdAt: string;
// };

// export type Order = {
//   id: string;
//   orderNumber: string;
//   buyerId: string;
//   buyerName: string;
//   /** Number the CSR calls to confirm. */
//   contactPhone: string;
//   address: { line1: string; city: string; province: string };
//   paymentMethod: PaymentMethod;
//   paymentStatus: PaymentStatus;
//   status: OrderStatus;
//   subtotal: number;
//   shipping: number;
//   total: number;
//   placedAt: string;
//   confirmedAt?: string | null;
//   confirmedBy?: string | null;
//   cancelledBy?: CancelledBy | null;
//   cancelReason?: string | null;
//   cancelledAt?: string | null;
//   suborders: Suborder[];
//   calls: ConfirmationCall[];
//   events: OrderEvent[];
// };

// export type OrdersFilter = {
//   tab?: OrderTab;
// };

// export type OrdersResponse = {
//   status: boolean;
//   message: string;
//   data?: {
//     rows: Order[];
//     meta: { total: number; page: number; limit: number };
//   };
// };



//new
export type OrdersFilter = {
  tab?: OrderTab;
};

export type OrderTab = "ALL" | "PENDING_PAYMENT"|"AWAITING_COD_CONFIRMATION" | "CONFIRMED" | "PARTIALLY_FULFILLED" | "COMPLETED" | "CANCELLED"| "EXPIRED" ;
export type PaymentMethod = "COD" | "CARD";

export interface GetOrdersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: OrderTab | "";
}
export interface OrderListItem {
  orderNumber: string;
  status: OrderTab;
  market: string; // e.g., "PK"
  paymentMethod: PaymentMethod;
  placedAt: string; // ISO 8601 timestamp
  subOrders: number; // Count of sub-orders in list view
  grandTotalMinor: number; // Minor units (e.g., 1350000 = PKR 13,500)
  currency: string;
  presentmentTotalMinor: number;
  presentmentCurrency: string;
}

export interface OrdersPaginationMeta {
  page: number;
  limit: number;
  total: number;
}

export interface OrdersListResponse {
  status: boolean;
  code: string;
  message: string;
  data: {
    data: OrderListItem[];
    meta: OrdersPaginationMeta;
  };
}



export type OrderStatus =
  | "AWAITING_COD_CONFIRMATION"
  | "CONFIRMED"
  | "CANCELLED"
  | (string & {});

export type SubOrderStatus =
  | "PENDING_ACCEPTANCE"
  | "ACCEPTED"
  | "REJECTED"
  | "SHIPPED"
  | "DELIVERED"
  | "COMPLETED"
  | (string & {});

export type OrderActorType = "BUYER" | "SELLER" | "ADMIN" | "SYSTEM" | (string & {});



export type OrderLineItem = {
  id: string;
  subOrderId: string;
  productId: string;
  variantId: string;
  productName: string;
  sku: string;
  size: string | null;
  color: string | null;
  imageUrl: string | null;
  quantity: number;
  currency: string;
  unitPriceMinor: number;
  lineSubtotalMinor: number;
  taxTotalMinor: number;
  commissionRuleId: string | null;
  commissionRateBps: number;
  commissionMinor: number;
  serviceFeeMinor: number;
  quantityRefunded: number;
  createdAt: string;
};

export type OrderBrand = {
  id: string;
  sellerId: string;
  slug: string;
  name: string;
  story: string | null;
  logoFileId: string | null;
  bannerFileId: string | null;
  ratingAvg: number;
  ratingCount: number;
  isVerified: boolean;
  status: "ACTIVE" | "INACTIVE" | (string & {});
  createdAt: string;
  updatedAt: string;
};

export type SubOrder = {
  id: string;
  subOrderNumber: string;
  orderId: string;
  sellerId: string;
  brandId: string;
  status: SubOrderStatus;
  currency: string;
  itemsSubtotalMinor: number;
  chargesTotalMinor: number;
  taxTotalMinor: number;
  totalMinor: number;
  promisedDispatchBy: string | null;
  sellerDispatchDate: string | null;
  acceptedAt: string | null;
  rejectedReason: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  returnWindowEndsAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  promisedDeliveryFrom: string | null;
  promisedDeliveryTo: string | null;
  lines: OrderLineItem[];
  charges: unknown[];
  shipments: unknown[];
  brand: OrderBrand;
};

export type OrderEvent = {
  id: string;
  orderId: string;
  subOrderId: string | null;
  fromStatus: string | null;
  toStatus: string;
  actorType: OrderActorType;
  actorUserId: string | null;
  reason: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

export type OrderMarket = {
  id: string;
  code: string;
  name: string;
  countryCode: string;
  currency: string;
  defaultLocale: string;
  timezone: string;
  isActive: boolean;
  adapterConfig: {
    tax: string;
    payment: string;
    shipping: string;
  };
  createdAt: string;
  updatedAt: string;
  isAcceptingOrders: boolean;
  codEnabled: boolean;
  cardEnabled: boolean;
  deliveryMethod: string;
  dutyTerms: string | null;
  returnRoute: string;
  returnAddress: string | null;
  returnWindowDays: number;
  transitMinDays: number;
  transitMaxDays: number;
  exportClearanceDays: number;
  dispatchCutoffHour: number;
};

export type OrderDetail = {
  id: string;
  orderNumber: string;
  marketId: string;
  buyerId: string;
  status: OrderStatus;
  paymentMethod: "COD" | "CARD" | (string & {});
  currency: string;
  itemsSubtotalMinor: number;
  deliveryTotalMinor: number;
  surchargeTotalMinor: number;
  taxTotalMinor: number;
  grandTotalMinor: number;
  buyerEmail: string;
  buyerPhone: string | null;
  shipFullName: string;
  shipPhone: string;
  shipLine1: string;
  shipLine2: string | null;
  shipCityId: string;
  shipCityName: string;
  shipRegionCode: string;
  shipPostalCode: string | null;
  idempotencyKey: string;
  holdExpiresAt: string | null;
  codConfirmedAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  placedAt: string;
  updatedAt: string;
  presentmentCurrency: string;
  presentmentTotalMinor: number;
  exchangeRateId: string | null;
  fxRate: number | null;
  dutyTerms: string | null;
  dutiesTotalMinor: number;
  shipCountryCode: string;
  subOrders: SubOrder[];
  events: OrderEvent[];
  market: OrderMarket;
};

export type OrderDetailResponse = {
  status: boolean;
  code: string;
  message: string;
  data: OrderDetail;
};