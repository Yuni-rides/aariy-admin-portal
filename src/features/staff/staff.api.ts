import { http } from "@/shared/api/http";
import {
  GetStaffApiResponse,
  GetStaffParams,
  InviteStaffApiResponse,
  InviteStaffPayload,
  IssueStaffLinkApiResponse,
  StaffActionApiResponse,
  StaffMember,
} from "./staff.types";

/** Needs staff.view (list, detail) and staff.manage (everything else). */
export const staffApi = {
  getStaff: async (params?: GetStaffParams) => {
    const clean = Object.fromEntries(Object.entries(params ?? {}).filter(([, v]) => v !== undefined && v !== ""));
    const res = await http.get<GetStaffApiResponse>("/admin/staff", { params: clean });
    return res.data;
  },

  getStaffMember: async (id: string) => {
    const res = await http.get<{ status: boolean; code: string; message: string; data: StaffMember }>(
      `/admin/staff/${id}`,
    );
    return res.data;
  },

  /** role: a built-in key (ADMIN, CSR, …) or a custom role's id. Also emails the setup link (valid 72 hours). */
  inviteStaff: async (payload: InviteStaffPayload) => {
    const res = await http.post<InviteStaffApiResponse>("/admin/staff", payload);
    return res.data;
  },

  /** PENDING: new setup link. ACTIVE: password reset link. The previous link stops working. */
  issueLink: async (staffUserId: string) => {
    const res = await http.post<IssueStaffLinkApiResponse>(`/admin/staff/${staffUserId}/link`);
    return res.data;
  },

  changeRole: async (id: string, role: string, reason?: string) => {
    const res = await http.patch<StaffActionApiResponse>(`/admin/staff/${id}/role`, { role, reason });
    return res.data;
  },

  /** Also ends all of their sessions. */
  deactivate: async (id: string, reason?: string) => {
    const res = await http.post<StaffActionApiResponse>(`/admin/staff/${id}/deactivate`, { reason });
    return res.data;
  },

  reactivate: async (id: string, reason?: string) => {
    const res = await http.post<StaffActionApiResponse>(`/admin/staff/${id}/reactivate`, { reason });
    return res.data;
  },
};
