import { http } from "@/shared/api/http";
import { categoryApi } from "@/features/categories/categories.api";
import { categoryPathOptions } from "@/features/categories/categories.helpers";
import {
  CreateSaleDto,
  GetSaleResponse,
  GetSalesResponse,
  PickItem,
  SalesQuery,
  SaveSaleResponse,
  UpdateSaleDto,
} from "./sales.types";

const PICKER_LIMIT = 20;
const MAX_LIMIT = 100;

type SellerRow = { name: string; brands?: { id: string; name: string; logoUrl?: string | null }[] };
type ProductRow = { id: string; name: string; brand?: string; images?: (string | null)[] };

export const SalesApi = {
  getSales: async ({ page = 1, limit = 10, search, state, type }: SalesQuery = {}): Promise<GetSalesResponse> => {
    const term = search?.trim();
    const res = await http.get<GetSalesResponse>("/admin/sales", {
      params: { page, limit, ...(state ? { state } : {}), ...(type ? { type } : {}), ...(term ? { search: term } : {}) },
    });
    return res.data;
  },

  getSale: async (saleId: string): Promise<GetSaleResponse> => {
    const res = await http.get<GetSaleResponse>(`/admin/sales/${saleId}`);
    return res.data;
  },

  createSale: async (dto: CreateSaleDto): Promise<SaveSaleResponse> => {
    const res = await http.post<SaveSaleResponse>("/admin/sales", dto);
    return res.data;
  },

  updateSale: async (saleId: string, dto: UpdateSaleDto): Promise<SaveSaleResponse> => {
    const res = await http.patch<SaveSaleResponse>(`/admin/sales/${saleId}`, dto);
    return res.data;
  },

  deleteSale: async (saleId: string): Promise<SaveSaleResponse> => {
    const res = await http.delete<SaveSaleResponse>(`/admin/sales/${saleId}`);
    return res.data;
  },
};

/** What the sale form can pick from. Each returns the best matches for `search`. */
export const salePickers = {
  brands: async (search: string): Promise<PickItem[]> => {
    const res = await http.get<{ data?: { data?: SellerRow[] } }>("/admin/sellers", {
      params: { status: "APPROVED", limit: MAX_LIMIT, ...(search ? { search } : {}) },
    });
    return (res.data.data?.data ?? []).flatMap((s) =>
      (s.brands ?? []).map((b) => ({
        id: b.id,
        name: b.name,
        note: s.name !== b.name ? s.name : undefined,
        image: b.logoUrl,
      })),
    );
  },

  categories: async (search: string): Promise<PickItem[]> => {
    const term = search.toLowerCase();
    return categoryPathOptions(await categoryApi.getStoreTree())
      .filter((o) => o.label.toLowerCase().includes(term))
      .map((o) => ({ id: o.value, name: o.label }));
  },

  products: async (search: string): Promise<PickItem[]> => {
    const res = await http.get<{ data?: { data?: ProductRow[] } }>("/admin/products", {
      params: { status: "APPROVED", limit: PICKER_LIMIT, ...(search ? { search } : {}) },
    });
    return (res.data.data?.data ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      note: p.brand,
      image: p.images?.[0],
    }));
  },
};
