import { http } from "@/shared/api/http";
import { ApiRule, CommissionTarget, RateDto, Ref, RuleKind, TaxBase } from "./tiers.types";

type ApiResponse<T> = { status: boolean; message: string; data?: T };

const PAGE_LIMIT = 100;
const SUBJECT_FIELD = { SELLER: "sellerId", BRAND: "brandId", CATEGORY: "categoryId" } as const;

type SellersPage = { data: Ref[]; meta: { total: number } };

export const TiersApi = {
  getRules: async (kind: RuleKind): Promise<ApiRule[]> => {
    const res = await http.get<ApiResponse<ApiRule[]>>(`/admin/rules/${kind}`);
    return res.data.data ?? [];
  },

  /** Saved as waiting: it starts once a second person approves it. */
  createCommission: async (target: CommissionTarget, dto: RateDto): Promise<string> => {
    const res = await http.post<ApiResponse<unknown>>("/admin/rules/commission", {
      scope: target.scope,
      ...(target.scope !== "DEFAULT" ? { [SUBJECT_FIELD[target.scope]]: target.subject?.id } : {}),
      ...dto,
    });
    return res.data.message;
  },

  createTax: async (base: TaxBase, vendorId: string | null, dto: RateDto): Promise<string> => {
    const res = await http.post<ApiResponse<unknown>>("/admin/rules/tax", {
      base,
      ...(vendorId ? { sellerId: vendorId } : {}),
      ...dto,
    });
    return res.data.message;
  },

  /** A waiting or planned rate goes at once; a running one ends after a second person approves. */
  removeRule: async (kind: RuleKind, id: string): Promise<string> => {
    const res = await http.delete<ApiResponse<unknown>>(`/admin/rules/${kind}/${id}`);
    return res.data.message;
  },

  decide: async (approvalId: string, decision: "APPROVE" | "REJECT"): Promise<string> => {
    const res = await http.post<ApiResponse<unknown>>(`/admin/approvals/${approvalId}/decision`, { decision });
    return res.data.message;
  },

  /** Every approved vendor, for the "one vendor" lists. */
  getVendors: async (): Promise<Ref[]> => {
    const load = async (page: number) => {
      const res = await http.get<ApiResponse<SellersPage>>("/admin/sellers", {
        params: { status: "APPROVED", page, limit: PAGE_LIMIT },
      });
      return res.data.data ?? { data: [], meta: { total: 0 } };
    };
    const first = await load(1);
    const pages = Math.ceil(first.meta.total / PAGE_LIMIT);
    const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => load(i + 2)));
    return [first, ...rest].flatMap((p) => p.data.map(({ id, name }) => ({ id, name })));
  },
};
