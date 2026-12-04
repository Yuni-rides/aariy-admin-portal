import { http } from "@/shared/api/http";
import { GetStaffApiResponse, GetStaffParams, InviteStaffApiResponse, InviteStaffPayload, IssueStaffLinkApiResponse, IssueStaffLinkPayload } from "./staff.types";

export const staffApi = {
  getStaff: async (params?: GetStaffParams) => {
    const res = await http.get<GetStaffApiResponse>("/admin/staff", { params });

    console.log("[staff api getStaff] ",res.data)
    return res.data;
  },


  inviteStaff: async (payload: InviteStaffPayload) => {
    const res = await http.post<InviteStaffApiResponse>("/admin/staff", payload);
        console.log("[staff api inviteStaff] ",res.data)

    return res.data;
  },




  issueLink: async (staffUserId: string,) => {
    const res = await http.post<IssueStaffLinkApiResponse>(
      `/admin/staff/${staffUserId}/link`,
   
    );
    return res.data;
  },
};