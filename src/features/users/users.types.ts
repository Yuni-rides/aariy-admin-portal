export type UserType = "BUYER" | "SELLER";

export type UserStatus = "ACTIVE" | "SUSPENDED" | "PENDING_DELETION" | "DELETED";


/** List tabs. DELETION_REQUESTED maps to the API status PENDING_DELETION. */
export type UserView = "ALL" | "ACTIVE" | "SUSPENDED" | "DELETION_REQUESTED" | "DELETED";

export type UserAddress = {
  id: string;
  line1: string;
  city: string;
  province: string;
  postalCode?: string;
  phone: string;
  isDefault: boolean;
};
export type PlatformUser = {
  id: string;
  name: string;
  email: string;           // server-masked
  mobile: string | null;   // server-masked, null ho sakta hai
  type: UserType;
  status: UserStatus;
  market: string;
  locale: string;
  ordersCount: number;
  lastOrderAt?: string | null;
  lastActiveAt?: string | null;

  sellerId?: string;
  sellerName?: string;
  sellerRole?: string;
  suspendedAt?: string | null;
  suspendReason?: string | null;
  deletionRequestedAt?: string | null;
  createdAt: string;

   totalSpent: number | null;
  activeSessions: number | null;
  addresses: UserAddress[] | null;
};

export type UsersFilter = {
  view?: UserView;
  type?: UserType;
};

// ── API shapes ──────────────────────────────────────────
export type ApiUser = {
  id: string;
  name: string;
  phone: string | null;
  email: string;
  type: UserType;
  seller: { name: string; role: string } | null;
  orders: number;
  status: UserStatus;
  staffRole: string | null;
  lastSignInAt: string | null;
  createdAt: string;
};

export type UserCounts = Record<UserStatus | "ALL", number>;

export type UsersQuery = {
  page: number;
  limit: number;
  search?: string;
  type?: UserType;
  status?: UserStatus;
};

export type UsersListResponse = {
  status: boolean;
  code: string;
  message: string;
  data: {
    data: ApiUser[];
    meta: { page: number; limit: number; total: number };
    counts: UserCounts;
  };
};



export type ReasonDto = { reason: string };

export type ActionResponse = {
  status: boolean;
  code: string;
  message: string;
  data?: unknown;
};