import { http } from "@/shared/api/http";
import { ApiUser, PlatformUser, UserStatus, UserView, UsersListResponse, UsersQuery } from "./users.types";

/** UI tab → API status param. "ALL" sends nothing. */
export const VIEW_TO_STATUS: Record<UserView, UserStatus | undefined> = {
  ALL: undefined,
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  DELETION_REQUESTED: "PENDING_DELETION",
  DELETED: "DELETED",
};

export const mapUser = (u: ApiUser): PlatformUser => ({
  id: u.id,
  name: u.name?.trim() || "Unnamed user",
  email: u.email,
  mobile: u.phone,
  type: u.type,
  status: u.status,
  ordersCount: u.orders ?? 0,
  lastActiveAt: u.lastSignInAt,
  sellerName: u.seller?.name,
  sellerRole: u.seller?.role,
  createdAt: u.createdAt,
  // Not in the list response — fill from GET /admin/users/:id later.
  market: "",
  locale: "",
  totalSpent: 0,
  activeSessions: 0,
  addresses: [],
});

export const usersApi = {
  getUsers: async ({ page, limit, search, type, status }: UsersQuery): Promise<UsersListResponse> => {
    const res = await http.get<UsersListResponse>("admin/users", {
      params: {
        page,
        limit,
        search: search?.trim() || undefined,
        type: type?.toLowerCase(), // aapne "buyer / seller" likha — 400 aaye to .toLowerCase() hata dein
        status,
      },
    });
    return res.data;
  },
};