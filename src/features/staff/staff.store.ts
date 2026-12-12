import { create } from "zustand";
import { useAuthStore } from "@/features/auth/auth.store";
import { GetStaffParams, InviteStaffDto, IssuedLink, SetupLinkKind, StaffMember, StaffWithoutTwoStep } from "./staff.types";
import { isValidEmail } from "./staff.helpers";
import { staffApi } from "./staff.api";

type Result = { success: boolean; message: string };
type LinkResult = Result & { link?: IssuedLink };

type StaffStore = {
  loading: boolean;
  saving: boolean;
  error: string | null;
  staff: StaffMember[];
  meta: { page: number; limit: number; total: number };
  /** Whole team, not just this page: active accounts without 2-step sign-in. */
  withoutTwoStep: StaffWithoutTwoStep[];

  fetchStaff: (params?: GetStaffParams) => Promise<void>;
  inviteStaff: (dto: InviteStaffDto) => Promise<LinkResult>;
  /** New setup link for a pending invite, or a password reset link for an active member. */
  issueLink: (id: string) => Promise<LinkResult>;
  changeRole: (id: string, role: string, reason?: string) => Promise<Result>;
  deactivate: (id: string, reason?: string) => Promise<Result>;
  reactivate: (id: string, reason?: string) => Promise<Result>;
};

const errorMessage = (e: unknown, fallback: string) => {
  const msg = (e as { response?: { data?: { message?: string | string[] } }; message?: string })?.response?.data
    ?.message;
  return (Array.isArray(msg) ? msg.join(", ") : msg) || (e as Error)?.message || fallback;
};

/** The signed-in admin's own row: they can't change their own role or deactivate themselves. */
export const isCurrentUser = (m: Pick<StaffMember, "id" | "email">) => {
  const u = useAuthStore.getState().user;
  return !!u && (m.id === u.id || m.email.toLowerCase() === u.email?.toLowerCase());
};

export const useStaffStore = create<StaffStore>((set, get) => {
  /** Last filters used, so actions can reload the same page. */
  let lastParams: GetStaffParams = { page: 1, limit: 20 };
  const reload = () => get().fetchStaff(lastParams);
  const find = (id: string) => get().staff.find((m) => m.id === id);

  /** Run an action, reload the list, and turn the outcome into a toast-ready result. */
  const act = async (fn: () => Promise<{ message?: string }>, fallbackOk: string, fallbackErr: string): Promise<Result> => {
    set({ saving: true });
    try {
      const res = await fn();
      await reload();
      return { success: true, message: res?.message || fallbackOk };
    } catch (e) {
      return { success: false, message: errorMessage(e, fallbackErr) };
    } finally {
      set({ saving: false });
    }
  };

  return {
    loading: false,
    saving: false,
    error: null,
    staff: [],
    meta: { page: 1, limit: 20, total: 0 },
    withoutTwoStep: [],

    fetchStaff: async (params) => {
      if (params) lastParams = params;
      set({ loading: true, error: null });
      try {
        const res = await staffApi.getStaff(lastParams);
        set({
          staff: Array.isArray(res?.data?.data) ? res.data.data : [],
          meta: res?.data?.meta ?? { page: 1, limit: lastParams.limit ?? 20, total: 0 },
          withoutTwoStep: res?.data?.withoutTwoStep ?? [],
          loading: false,
        });
      } catch (e) {
        set({ error: errorMessage(e, "Couldn't load staff"), loading: false });
      }
    },

    inviteStaff: async (dto) => {
      const name = dto.name.trim();
      const email = dto.email.trim().toLowerCase();
      if (!name) return { success: false, message: "Name is required" };
      if (!isValidEmail(email)) return { success: false, message: "Enter a valid email" };
      if (!dto.role) return { success: false, message: "Choose a role" };

      set({ saving: true });
      try {
        const res = await staffApi.inviteStaff({ fullName: name, email, role: dto.role });
        const created = res?.data;
        await reload();
        const link: IssuedLink | undefined = created?.setupLink
          ? {
              kind: "SETUP",
              staffName: name,
              email,
              url: created.setupLink,
              expiresAt: created.setupLinkExpiresAt ?? "",
            }
          : undefined;
        return {
          success: true,
          message: res?.message || `${name} invited as ${created?.roleName ?? dto.role}`,
          link,
        };
      } catch (e) {
        // 409 email exists, 403 only a super admin can give the super admin role.
        return { success: false, message: errorMessage(e, "Couldn't invite this person") };
      } finally {
        set({ saving: false });
      }
    },

    issueLink: async (id) => {
      const m = find(id);
      set({ saving: true });
      try {
        const res = await staffApi.issueLink(id);
        const data = res?.data;
        const kind: SetupLinkKind = data?.kind ?? (m?.status === "PENDING" ? "SETUP" : "RESET");
        await reload();
        return {
          success: true,
          message: res?.message || (kind === "SETUP" ? "New setup link created" : "Password reset link created"),
          link: data?.link
            ? { kind, staffName: m?.name ?? "", email: m?.email ?? "", url: data.link, expiresAt: data.expiresAt ?? "" }
            : undefined,
        };
      } catch (e) {
        // 400 "Reactivate this account before sending a link"
        return { success: false, message: errorMessage(e, "Couldn't create the link") };
      } finally {
        set({ saving: false });
      }
    },

    changeRole: async (id, role, reason) => {
      const m = find(id);
      if (m && (m.customRoleId ?? m.role) === role) return { success: false, message: "This person already has that role" };
      return act(() => staffApi.changeRole(id, role, reason), "Role changed", "Couldn't change the role");
    },

    deactivate: (id, reason) =>
      act(() => staffApi.deactivate(id, reason), "Account deactivated", "Couldn't deactivate the account"),

    reactivate: (id, reason) =>
      act(() => staffApi.reactivate(id, reason), "Account reactivated", "Couldn't reactivate the account"),
  };
});
