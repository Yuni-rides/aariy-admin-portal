import { create } from "zustand";
import { OrderApi } from "./order.api";
import { OrderDetail, OrderListItem, OrdersFilter } from "./orders.types";

type OrdersStore = {
  loading: boolean;
  error: string | null;
  orders: OrderListItem[];
  total: number;
  page: number;
  limit: number;


  detailLoading: boolean;
  detailError: string | null;
  orderDetail: OrderDetail | null;

  fetchOrders: (
    page?: number,
    limit?: number,
    filter?: OrdersFilter,
    search?: string
  ) => Promise<void>;

  fetchOrderDetail: (orderNumber: string) => Promise<OrderDetail | null>;
  clearOrderDetail: () => void;
};

export const useOrdersStore = create<OrdersStore>((set) => ({
  loading: false,
  error: null,
  orders: [],
  total: 0,
  page: 1,
  limit: 20,


  detailLoading: false,
  detailError: null,
  orderDetail: null,

  fetchOrders: async (page = 1, limit = 20, filter, search) => {
    set({ loading: true, error: null });
    try {
      const res = await OrderApi.getOrders({
        page,
        limit,
        search,
        status: filter?.tab && filter.tab !== "ALL" ? filter.tab : undefined,
      });

      const payload = res.data;

      set({
        orders: payload?.data ?? [],
        total: payload?.meta?.total ?? 0,
        page: payload?.meta?.page ?? page,
        limit: payload?.meta?.limit ?? limit,
        loading: false,
      });
    } catch (e: any) {
      set({
        error: e?.response?.data?.message ?? "Something went wrong",
        loading: false,
      });
    }
  },



  fetchOrderDetail: async (orderNumber) => {
    if (!orderNumber.trim()) {
      set({ detailError: "Order number is required", detailLoading: false });
      return null;
    }

    set({ detailLoading: true, detailError: null });
    try {
      const res = await OrderApi.getOrderDetail(orderNumber);
      const detail = res.data ?? null;

      set({
        orderDetail: detail,
        detailLoading: false,
      });

      return detail;
    } catch (e: any) {
      set({
        detailError: e?.response?.data?.message ?? "Couldn't load order details",
        detailLoading: false,
      });
      return null;
    }
  },

  clearOrderDetail: () => set({ orderDetail: null, detailError: null, detailLoading: false }),
}));