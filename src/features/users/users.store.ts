import { create } from "zustand";
import { PlatformUser, UserCounts, UsersFilter } from "./users.types";
import { usersApi, mapUser, VIEW_TO_STATUS, apiErrorMessage } from "./users.api";

type Result = { success: boolean; message: string };

const EMPTY_COUNTS: UserCounts = { ACTIVE: 0, SUSPENDED: 0, PENDING_DELETION: 0, DELETED: 0, ALL: 0 };

type UsersStore = {
  loading: boolean;
  saving: boolean;
  error: string | null;
  users: PlatformUser[];
  total: number;
  page: number;
  limit: number;
  counts: UserCounts;

  

  fetchUsers: (page?: number, limit?: number, filter?: UsersFilter, search?: string) => Promise<void>;
  suspendUser: (id: string, reason: string) => Promise<Result>;
reactivateUser: (id: string, reason: string) => Promise<Result>;
  signOutEverywhere: (id: string) => Promise<Result>;
  approveDeletion: (id: string) => Promise<Result>;
  declineDeletion: (id: string) => Promise<Result>;
};

export const useUsersStore = create<UsersStore>((set, get) => {
  // Typing in search fires overlapping requests; only the latest may write.
  let requestSeq = 0;
let lastArgs: [number, number, UsersFilter | undefined, string | undefined] = [1, 10, undefined, undefined];
const refetch = () => get().fetchUsers(...lastArgs);
  const find = (id: string) => get().users.find((u) => u.id === id);
  const patch = (id: string, changes: Partial<PlatformUser>) =>
    set({ users: get().users.map((u) => (u.id === id ? { ...u, ...changes } : u)) });

  return {
    loading: false,
    saving: false,
    error: null,
    users: [],
    total: 0,
    page: 1,
    limit: 10,
    counts: EMPTY_COUNTS,

    fetchUsers: async (page = 1, limit = 10, filter, search) => {
      const seq = ++requestSeq;
      set({ loading: true, error: null });
      try {
        const res = await usersApi.getUsers({
          page,
          limit,
          search,
          type: filter?.type,
          status: filter?.view ? VIEW_TO_STATUS[filter.view] : undefined,
        });
        if (seq !== requestSeq) return;
        const { data, meta, counts } = res.data;
        set({
          users: data.map(mapUser),
          total: meta.total,
          page: meta.page,
          limit: meta.limit,
          counts: counts ?? EMPTY_COUNTS,
          loading: false,
        });
      } catch (e: any) {
        if (seq !== requestSeq) return;
        set({
          users: [],
          total: 0,
          error: e?.response?.data?.message ?? "Something went wrong",
          loading: false,
        });
      }
    },

    // ── Actions: endpoints pending, local only ──────────────
 suspendUser: async (id, reason) => {
  const trimmed = reason.trim();
  if (!trimmed) return { success: false, message: "Add a reason for the suspension" };
  const user = find(id);
  if (!user) return { success: false, message: "User not found" };
  if (user.status !== "ACTIVE") return { success: false, message: "Only active users can be suspended" };

  set({ saving: true });
  try {
    const res = await usersApi.suspendUser(id, { reason: trimmed });
    // Show it at once, then let the server settle the row, tab and counts.
    patch(id, { status: "SUSPENDED", suspendedAt: new Date().toISOString(), suspendReason: trimmed, activeSessions: 0 });
    refetch();
    return { success: true, message: res.message || `${user.name} suspended` };
  } catch (e:any) {
    return { success: false, message: e?.response?.data?.message  };
  } finally {
    set({ saving: false });
  }
},
  reactivateUser: async (id, reason) => {
  const trimmed = reason.trim();
  if (!trimmed) return { success: false, message: "Add a reason for reactivating" };
  const user = find(id);
  if (!user || user.status !== "SUSPENDED")
    return { success: false, message: "Only suspended users can be reactivated" };

  set({ saving: true });
  try {
    const res = await usersApi.reactivateUser(id, { reason: trimmed });
    patch(id, { status: "ACTIVE", suspendedAt: null, suspendReason: null });
    refetch();
    return { success: true, message: res.message || `${user.name} reactivated` };
  } catch (e:any) {
    return { success: false, message:  e?.response?.data?.message };
  } finally {
    set({ saving: false });
  }
},

signOutEverywhere: async (id) => {
  const user = find(id);
  if (!user) return { success: false, message: "User not found" };

  set({ saving: true });
  try {
    const res = await usersApi.signOutEverywhere(id);
    // No refetch: status and counts don't change, and the list API doesn't
    // send sessions, so a refetch would reset this back to "unknown".
    patch(id, { activeSessions: 0 });
    return { success: true, message: res.message || `${user.name} signed out of all devices` };
  } catch (e) {
    return { success: false, message: apiErrorMessage(e, "Couldn't sign the user out") };
  } finally {
    set({ saving: false });
  }
},

    approveDeletion: async (id) => {
      const user = find(id);
      if (!user || user.status !== "PENDING_DELETION") return { success: false, message: "There is no pending deletion request" };
      set({ saving: true });
      // TODO(api): await usersApi.approveDeletion(id);
      patch(id, { status: "DELETED", activeSessions: 0, addresses: [], lastActiveAt: null });
      set({ saving: false });
      return { success: true, message: `${user.name}'s account deleted` };
    },

    declineDeletion: async (id) => {
      const user = find(id);
      if (!user || user.status !== "PENDING_DELETION") return { success: false, message: "There is no pending deletion request" };
      set({ saving: true });
      // TODO(api): await usersApi.declineDeletion(id);
      patch(id, { status: "ACTIVE", deletionRequestedAt: null });
      set({ saving: false });
      return { success: true, message: "Deletion request declined" };
    },
  };
});