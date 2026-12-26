import { create } from "zustand";
import { apiErrorMessage } from "@/shared/helpers/apiError";
import { DashboardApi } from "./dashboard.api";
import { DashboardCounts } from "./dashboard.types";

type DashboardStore = {
  loading: boolean;
  error: string | null;
  data: DashboardCounts | null;

  fetchDashboard: () => Promise<void>;
};

export const useDashboardStore = create<DashboardStore>((set) => ({
  loading: false,
  error: null,
  data: null,

  fetchDashboard: async () => {
    set({ loading: true, error: null });
    try {
      set({ data: await DashboardApi.getCounts(), loading: false });
    } catch (err) {
      set({ error: apiErrorMessage(err, "Could not load the dashboard"), loading: false });
    }
  },
}));
