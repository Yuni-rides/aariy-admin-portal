import { http } from "@/shared/api/http";
import {
  PaymentMethod,
  Plan,
  PlanId,
  PortalModuleKey,
  RecordPaymentDto,
  SavePlanDto,
  VendorPlan,
  VendorPlanQuery,
  VendorPlanStatus,
} from "./plans.types";

type ApiResponse<T> = { status: boolean; message: string; data?: T };

/** Money is in paisa on the API and in rupees on these screens. */
const PAISA = 100;

type ApiPlan = {
  code: PlanId;
  name: string;
  priceMinor: number;
  description: string;
  modules: PortalModuleKey[];
  services: string[];
  vendorCount: number;
  activeCount: number;
};

type ApiVendorPlan = {
  seller: { id: string; name: string };
  plan: PlanId;
  status: VendorPlanStatus;
  periodStart: string | null;
  periodEnd: string | null;
  payments: {
    id: string;
    plan: PlanId;
    amountMinor: number;
    method: PaymentMethod;
    reference: string | null;
    paidOn: string;
    periodStart: string;
    periodEnd: string;
  }[];
};

type ApiVendorPage = { data: ApiVendorPlan[]; meta: { total: number }; dueCount: number };

export type VendorPlanPage = { vendors: VendorPlan[]; total: number; dueCount: number };

const toPlan = (p: ApiPlan): Plan => ({
  id: p.code,
  name: p.name,
  price: p.priceMinor / PAISA,
  description: p.description,
  access: p.modules,
  services: p.services,
  vendorCount: p.vendorCount,
  activeCount: p.activeCount,
});

const toVendorPlan = (v: ApiVendorPlan): VendorPlan => ({
  vendorId: v.seller.id,
  vendorName: v.seller.name,
  planId: v.plan,
  status: v.status,
  periodStart: v.periodStart,
  periodEnd: v.periodEnd,
  payments: v.payments.map((p) => ({
    id: p.id,
    planId: p.plan,
    amount: p.amountMinor / PAISA,
    method: p.method,
    reference: p.reference ?? undefined,
    paidOn: p.paidOn,
    periodStart: p.periodStart,
    periodEnd: p.periodEnd,
  })),
});

export const PlansApi = {
  getPlans: async (): Promise<Plan[]> => {
    const res = await http.get<ApiResponse<ApiPlan[]>>("/admin/plans");
    return (res.data.data ?? []).map(toPlan);
  },

  updatePlan: async (id: PlanId, dto: SavePlanDto): Promise<void> => {
    await http.patch(`/admin/plans/${id}`, {
      priceMinor: Math.round(dto.price * PAISA),
      description: dto.description,
      modules: dto.access,
      services: dto.services,
    });
  },

  /** Vendors who need to pay come first. */
  getVendors: async ({ search, planId, status, page, limit }: VendorPlanQuery): Promise<VendorPlanPage> => {
    const res = await http.get<ApiResponse<ApiVendorPage>>("/admin/plans/vendors", {
      params: { page, limit, search: search?.trim() || undefined, plan: planId, status },
    });
    const body = res.data.data;
    return {
      vendors: (body?.data ?? []).map(toVendorPlan),
      total: body?.meta.total ?? 0,
      dueCount: body?.dueCount ?? 0,
    };
  },

  /** Returns the last paid day. */
  recordPayment: async (vendorId: string, dto: RecordPaymentDto): Promise<string> => {
    const res = await http.post<ApiResponse<{ periodEnd: string }>>(`/admin/plans/vendors/${vendorId}/payments`, {
      plan: dto.planId,
      amountMinor: Math.round(dto.amount * PAISA),
      method: dto.method,
      reference: dto.reference,
      paidOn: dto.paidOn,
    });
    return res.data.data?.periodEnd ?? "";
  },

  moveToFree: async (vendorId: string): Promise<void> => {
    await http.delete(`/admin/plans/vendors/${vendorId}`);
  },
};
