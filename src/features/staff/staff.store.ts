import { create } from "zustand";
import { useAuthStore } from "@/features/auth/auth.store";
import { GetStaffParams, InviteStaffDto, IssuedLink, SetupLinkKind, StaffMember, StaffRole, StaffWithoutTwoStep } from "./staff.types";
import { STAFF_MOCK } from "./staff.mock";
import { useRolesStore } from "@/features/roles/roles.store";
import { SUPER_ADMIN_ROLE_ID, roleName } from "@/features/roles/roles.helpers";
import { LINK_TTL_HOURS, isValidEmail } from "./staff.helpers";
import { staffApi } from "./staff.api";

type Result = { success: boolean; message: string };
type LinkResult = Result & { link?: IssuedLink };

type StaffStore = {
  loading: boolean;
  saving: boolean;
  error: string | null;
  staff: StaffMember[];
    meta: {
    page: number;
    limit: number;
    total: number;
  };
  withoutTwoStep: StaffWithoutTwoStep[];


  fetchStaff: () => Promise<void>;
  inviteStaff: (dto: InviteStaffDto) => Promise<LinkResult>;
  /** New setup link for a pending invite, or a password reset link for an active member. */
  issueLink: (id: string) => Promise<LinkResult>;
  changeRole: (id: string, role: StaffRole) => Promise<Result>;
  deactivate: (id: string) => Promise<Result>;
  reactivate: (id: string) => Promise<Result>;
  revokeInvite: (id: string) => Promise<Result>;
};

const currentUser = () => useAuthStore.getState().user;
const actorName = () => {
  const u = currentUser();
  return [u?.firstName, u?.lastName].filter(Boolean).join(" ") || "Super admin";
};

/** Rows that belong to the signed-in admin, who can't change or switch off their own access. */
export const isCurrentUser = (m: Pick<StaffMember, "email" | "name">) => {
  const u = currentUser();
  return !!u && (m.email.toLowerCase() === u.email?.toLowerCase() || m.name === actorName());
};

const makeLink = (m: StaffMember, kind: SetupLinkKind): IssuedLink => {
  // TODO(api): the backend creates the token and returns the link; this is a stand-in.
  const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return {
   kind: kind,
    staffName: m.name,
    email: m.email,
    url: `${origin}/set-password?token=${token}`,
    expiresAt: new Date(Date.now() + LINK_TTL_HOURS * 3600_000).toISOString(),
  };
};

export const useStaffStore = create<StaffStore>((set, get) => {
  const source = () => (get().staff.length ? get().staff : STAFF_MOCK);
  const find = (id: string) => source().find((m) => m.id === id);
  const patch = (id: string, changes: Partial<StaffMember>) =>
    set({ staff: source().map((m) => (m.id === id ? { ...m, ...changes } : m)) });

  const activeSuperAdmins = () =>
    source().filter((m) => m.role === SUPER_ADMIN_ROLE_ID && m.status === "ACTIVE").length;

  return {
    loading: false,
    saving: false,
    error: null,
    staff: [],
      meta: {
    page: 1,
    limit: 10,
    total: 0,
  },
  withoutTwoStep: [],


fetchStaff: async (params?: GetStaffParams) => {
  set({ loading: true, error: null });
  try {
    const res = await staffApi.getStaff(params);
    const list = Array.isArray(res?.data?.data) ? res.data.data : [];

    set({
      staff: list,
      meta: res?.data?.meta ?? null,
      withoutTwoStep: res?.data?.withoutTwoStep ?? [],
      loading: false,
    });
  } catch (e: any) {
    set({
      error: e?.response?.data?.message ?? e?.message ?? "Something went wrong",
      loading: false,
    });
  }
},

 inviteStaff: async (dto) => {
  const name = dto.name.trim();
  const email = dto.email.trim().toLowerCase();
  if (!name) return { success: false, message: "Name is required" };
  if (!isValidEmail(email)) return { success: false, message: "Enter a valid email" };

  const roles = useRolesStore.getState().roles;
  if (dto.role === SUPER_ADMIN_ROLE_ID || !roles.some((r) => r.id === dto.role)) {
    return { success: false, message: "Choose a role" };
  }
  if (source().some((m) => m.email.toLowerCase() === email)) {
    return { success: false, message: "Someone with this email is already on the staff list" };
  }

  set({ saving: true });
  try {
    const res = await staffApi.inviteStaff({
      fullName: name,
      email,
      role: dto.role,
    });

    const created = res?.data;
    const member: StaffMember = {
      id: created?.id ?? `staff-${Date.now()}`,
      name,
      email,
      role: created?.role ?? dto.role,
      customRoleId: created?.customRoleId ?? null,
      roleName: created?.roleName ?? roleName(roles, dto.role),
      status: created?.status ?? "PENDING",
      twoStepEnabled: Boolean(created?.mfaEnrolled),
      setupLinkExpired: false,
      lastLoginAt: null,
      createdAt: new Date().toISOString(),
    };

    const link = created?.setupLink
      ? ({
          url: created.setupLink,
          expiresAt: created.setupLinkExpiresAt ?? "",
          kind: "SETUP",
        } as IssuedLink)
      : undefined;

    set({
      staff: [...source(), member],
      saving: false,
    });

    return {
      success: res?.status ?? true,
      message: res?.message ?? `${name} invited as ${member.roleName ?? dto.role}`,
      link,
    };
  } catch (e: any) {
    set({ saving: false });
    return {
      success: false,
      message: e?.response?.data?.message ?? e?.message ?? "Failed to invite staff",
    };
  }
},



issueLink: async (id) => {
  const m = find(id);
  if (!m) return { success: false, message: "Staff member not found" };
  if (m.status === "DEACTIVATED") {
    return { success: false, message: "Reactivate this account first" };
  }

  set({ saving: true });
  const fallbackKind: SetupLinkKind = m.status === "PENDING" ? "SETUP" : "RESET";

  try {
    const res = await staffApi.issueLink(id);
    const data = res?.data;
    const kind: SetupLinkKind = data?.kind ?? fallbackKind;

    patch(id, {
      setupLinkExpired: false,
      linkExpiresAt: data?.expiresAt ?? null,
    });

 const link: IssuedLink | undefined = data?.link
  ? {
     staffName : m.name,
      email: m.email,
      
      kind:kind,
      url: data.link,
      expiresAt: data.expiresAt ?? "",
    }
  : undefined;
    set({ saving: false });
    return {
      success: res?.status ?? true,
      message:
        res?.message ??
        (kind === "SETUP" ? "New setup link created" : "Password reset link created"),
      link,
    };
  } catch (e: any) {
    set({ saving: false });
    return {
      success: false,
      message: e?.response?.data?.message ?? e?.message ?? "Failed to issue link",
    };
  }
},

    changeRole: async (id, role) => {
      const m = find(id);
      if (!m) return { success: false, message: "Staff member not found" };
      if (isCurrentUser(m)) return { success: false, message: "You can't change your own role" };
      if (m.role === SUPER_ADMIN_ROLE_ID && activeSuperAdmins() <= 1)
        return { success: false, message: "There must always be at least one super admin" };
      if (role === m.role) return { success: true, message: "No change" };
      if (role === SUPER_ADMIN_ROLE_ID) return { success: false, message: "Super admin can't be given from here" };
      set({ saving: true });
      // TODO(api): await staffApi.changeRole(id, role);
      patch(id, { role });
      set({ saving: false });
      return { success: true, message: `${m.name} is now ${roleName(useRolesStore.getState().roles, role)}` };
    },

    deactivate: async (id) => {
      const m = find(id);
      if (!m || m.status !== "ACTIVE") return { success: false, message: "Only active accounts can be deactivated" };
      if (isCurrentUser(m)) return { success: false, message: "You can't deactivate your own account" };
      if (m.role === SUPER_ADMIN_ROLE_ID && activeSuperAdmins() <= 1)
        return { success: false, message: "There must always be at least one super admin" };
      set({ saving: true });
      // TODO(api): await staffApi.deactivate(id); — also ends their sessions.
      patch(id, { status: "DEACTIVATED", linkExpiresAt: null });
      set({ saving: false });
      return { success: true, message: `${m.name} can no longer sign in` };
    },

    reactivate: async (id) => {
      const m = find(id);
      if (!m || m.status !== "DEACTIVATED") return { success: false, message: "This account isn't deactivated" };
      set({ saving: true });
      // TODO(api): await staffApi.reactivate(id);
      patch(id, { status: "ACTIVE" });
      set({ saving: false });
      return { success: true, message: `${m.name} reactivated` };
    },

    revokeInvite: async (id) => {
      const m = find(id);
      if (!m || m.status !== "PENDING") return { success: false, message: "Only pending invites can be revoked" };
      set({ saving: true });
      // TODO(api): await staffApi.revokeInvite(id);
      set({ staff: source().filter((x) => x.id !== id), saving: false });
      return { success: true, message: `Invite for ${m.email} revoked` };
    },
  };
});
