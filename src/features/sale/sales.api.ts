import { http } from "@/shared/api/http";
import {
  CreateSaleDto,
  GetSalesResponse,
  SalesQuery,
  SaveSaleResponse,
  UpdateSaleDto,
} from "./sales.types";

export const SalesApi = {
  getSales: async (query: SalesQuery = {}): Promise<GetSalesResponse> => {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const search = query.search?.trim();
    const state = query.state ?? false;



    console.log('fetch sales ',query)
    const res = await http.get<GetSalesResponse>("/admin/sales", {
      params: {
        page,
        limit,
        ...(state ? { state } : {}),
        ...(search ? { search } : {}),
      },
    });

    return res.data;
  },

  createSale: async (dto: CreateSaleDto): Promise<SaveSaleResponse> => {
    const res = await http.post<SaveSaleResponse>("/admin/sales", dto);
    return res.data;
  },

  updateSale: async (
    saleId: string,
    dto: UpdateSaleDto,
  ): Promise<SaveSaleResponse> => {
    const res = await http.patch<SaveSaleResponse>(
      `/admin/sales/${saleId}`,
      dto,
    );
    return res.data;
  },

  toggleSaleActive: async (
    saleId: string,
    isActive: boolean,
  ): Promise<SaveSaleResponse> => {
    return SalesApi.updateSale(saleId, { isActive });
  },
};