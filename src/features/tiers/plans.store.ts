import { create } from "zustand";
import { apiErrorMessage } from "@/shared/helpers/apiError";
import { PlansApi } from "./plans.api";
import { Plan, PlanId, RecordPaymentDto, SavePlanDto, VendorPlan, VendorPlanQuery } from "./plans.types";

export const VENDORS_PER_PAGE = 20;

type PaymentResult = { error: string | null; periodEnd: string };

type PlansStore = {
  plans: Plan[];
  /** One page of vendors, those who need to pay first. */
  vendorPlans: VendorPlan[];
  total: number;
  /** Every vendor whose paid month is over, whatever the filters. */
  dueCount: number;
  plansLoading: boolean;
  vendorsLoading: boolean;
  error: string | null;

  fetchPlans: () => Promise<void>;
  /** Without a query: the last one again. */
  fetchVendors: (query?: VendorPlanQuery) => Promise<void>;
  /** These return an error to show, or null when saved. */
  updatePlan: (id: PlanId, dto: SavePlanDto) => Promise<string | null>;
  moveToFree: (vendorId: string) => Promise<string | null>;
  recordPayment: (vendorId: string, dto: RecordPaymentDto) => Promise<PaymentResult>;
};

let lastQuery: VendorPlanQuery = { page: 1, limit: VENDORS_PER_PAGE };
let lastRequest = 0;

export const usePlansStore = create<PlansStore>((set, get) => {
  const refresh = () => Promise.all([get().fetchPlans(), get().fetchVendors()]);

  return {
    plans: [],
    vendorPlans: [],
    total: 0,
    dueCount: 0,
    plansLoading: false,
    vendorsLoading: false,
    error: null,

    fetchPlans: async () => {
      set({ plansLoading: true, error: null });
      try {
        set({ plans: await PlansApi.getPlans() });
      } catch (err) {
        set({ error: apiErrorMessage(err, "Could not load the plans") });
      } finally {
        set({ plansLoading: false });
      }
    },

    fetchVendors: async (query = lastQuery) => {
      lastQuery = query;
      const request = ++lastRequest;
      set({ vendorsLoading: true, error: null });
      try {
        const { vendors, total, dueCount } = await PlansApi.getVendors(query);
        // A slower answer to an older search must not replace the newest one.
        if (request === lastRequest) set({ vendorPlans: vendors, total, dueCount });
      } catch (err) {
        if (request === lastRequest) set({ error: apiErrorMessage(err, "Could not load the vendors") });
      } finally {
        if (request === lastRequest) set({ vendorsLoading: false });
      }
    },

    updatePlan: async (id, dto) => {
      try {
        await PlansApi.updatePlan(id, dto);
        await refresh();
        return null;
      } catch (err) {
        return apiErrorMessage(err, "Could not save the plan");
      }
    },

    moveToFree: async (vendorId) => {
      try {
        await PlansApi.moveToFree(vendorId);
        await refresh();
        return null;
      } catch (err) {
        return apiErrorMessage(err, "Could not move this vendor to Free");
      }
    },

    recordPayment: async (vendorId, dto) => {
      try {
        const periodEnd = await PlansApi.recordPayment(vendorId, dto);
        await refresh();
        return { error: null, periodEnd };
      } catch (err) {
        return { error: apiErrorMessage(err, "Could not record the payment"), periodEnd: "" };
      }
    },
  };
});
