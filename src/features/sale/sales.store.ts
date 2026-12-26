import { create } from "zustand";
import { apiErrorMessage } from "@/shared/helpers/apiError";
import { SalesApi } from "./sales.api";
import { CreateSaleDto, Sale, SalesQuery, SaveSaleResponse, UpdateSaleDto } from "./sales.types";

type ActionResult = { success: boolean; message: string };

type SalesStore = {
  sales: Sale[];
  total: number;
  loading: boolean;
  saving: boolean;
  error: string | null;
  lastQuery: SalesQuery;
  fetchSales: (query?: SalesQuery) => Promise<void>;
  createSale: (dto: CreateSaleDto) => Promise<ActionResult>;
  updateSale: (saleId: string, dto: UpdateSaleDto) => Promise<ActionResult>;
  deleteSale: (saleId: string) => Promise<ActionResult>;
};

export const useSalesStore = create<SalesStore>((set, get) => {
  /** Newest list request; an older, slower answer must not replace it. */
  let latest = 0;

  /** Runs one change, then loads the list again so states and totals are the server's. */
  const save = async (run: () => Promise<SaveSaleResponse>, fallback: string): Promise<ActionResult> => {
    set({ saving: true });
    try {
      const res = await run();
      if (!res.status) return { success: false, message: res.message || fallback };
      await get().fetchSales(get().lastQuery);
      return { success: true, message: res.message };
    } catch (err) {
      return { success: false, message: apiErrorMessage(err, fallback) };
    } finally {
      set({ saving: false });
    }
  };

  return {
    sales: [],
    total: 0,
    loading: false,
    saving: false,
    error: null,
    lastQuery: {},

    fetchSales: async (query = {}) => {
      const request = ++latest;
      set({ loading: true, error: null, lastQuery: query });
      try {
        const res = await SalesApi.getSales(query);
        if (request !== latest) return;
        if (!res.status || !res.data) throw new Error(res.message);
        set({ sales: res.data.data, total: res.data.meta.total, loading: false });
      } catch (err) {
        if (request !== latest) return;
        set({ loading: false, error: apiErrorMessage(err, "Could not load sales") });
      }
    },

    createSale: (dto) => save(() => SalesApi.createSale(dto), "Could not save the sale"),
    updateSale: (id, dto) => save(() => SalesApi.updateSale(id, dto), "Could not save the sale"),
    deleteSale: (id) => save(() => SalesApi.deleteSale(id), "Could not delete the sale"),
  };
});
