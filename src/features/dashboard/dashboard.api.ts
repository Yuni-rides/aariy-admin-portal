import { http } from "@/shared/api/http";
import { DashboardCounts } from "./dashboard.types";

export const DashboardApi = {
  getCounts: async (): Promise<DashboardCounts> => {
    const res = await http.get<{ data: DashboardCounts }>("/admin/dashboard");
    return res.data.data;
  },
};
