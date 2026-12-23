import { http } from "@/shared/api/http";
import { GetOrdersParams, OrderDetailResponse, OrdersListResponse } from "./orders.types";


export const OrderApi = {
getOrders: async ({
    page = 1,
    limit = 20,
    search,
    status,
  }: GetOrdersParams = {}): Promise<OrdersListResponse> => {
    const params = new URLSearchParams();

    params.append("page", String(page));
    params.append("limit", String(limit));
    if (search?.trim()) params.append("search", search.trim());
    if (status) params.append("status", status);

    const res = await http.get<OrdersListResponse>(
      `/admin/orders?${params.toString()}`
    );

    return res.data;
  },


  getOrderDetail: async (orderNumber: string): Promise<OrderDetailResponse> => {
    const res = await http.get<OrderDetailResponse>(
      `/admin/orders/${encodeURIComponent(orderNumber)}`
    );
    return res.data;
  },
}