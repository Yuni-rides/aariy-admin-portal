import { create } from "zustand";
import { PLANS_MOCK, VENDOR_PLANS_MOCK } from "./plans.mock";
import { daysLeft, nextPeriod } from "./plans.helpers";
import { Plan, PlanId, RecordPaymentDto, SavePlanDto, VendorPlan } from "./plans.types";

type PlansStore = {
  plans: Plan[];
  vendorPlans: VendorPlan[];
  updatePlan: (id: PlanId, dto: SavePlanDto) => void;
  moveToFree: (vendorId: string) => void;
  recordPayment: (vendorId: string, dto: RecordPaymentDto) => void;
};

/** UI only for now: everything stays in memory and resets on reload. */
export const usePlansStore = create<PlansStore>((set) => ({
  // TODO(api): load plans and vendor plans from the backend.
  plans: PLANS_MOCK,
  vendorPlans: VENDOR_PLANS_MOCK,

  // TODO(api): save the plan. Access applies right away and the vendor portal's backend must enforce it;
  // the price applies from each vendor's next payment.
  updatePlan: (id, dto) =>
    set((s) => ({ plans: s.plans.map((p) => (p.id === id ? { ...p, ...dto } : p)) })),

  // TODO(api): end the paid plan today. Payments stay in the history.
  moveToFree: (vendorId) =>
    set((s) => ({
      vendorPlans: s.vendorPlans.map((v) =>
        v.vendorId === vendorId ? { ...v, planId: "FREE", periodStart: null, periodEnd: null } : v,
      ),
    })),

  // TODO(api): record the payment. The backend should work out the period and expire it itself.
  recordPayment: (vendorId, dto) =>
    set((s) => ({
      vendorPlans: s.vendorPlans.map((v) => {
        if (v.vendorId !== vendorId) return v;
        const { start, end } = nextPeriod(v, dto.planId);
        const early = v.planId === dto.planId && !!v.periodEnd && daysLeft(v.periodEnd) >= 0;
        return {
          ...v,
          planId: dto.planId,
          // Paid early: keep the running month's start and move the end.
          periodStart: early ? v.periodStart : start,
          periodEnd: end,
          payments: [
            { ...dto, id: `pay-${vendorId}-${v.payments.length + 1}`, periodStart: start, periodEnd: end },
            ...v.payments,
          ],
        };
      }),
    })),
}));
