import { create } from "zustand";
import { SalesApi } from "./sales.api";
import {
  CreateSaleDto,
  Sale,
  SalesQuery,
  UpdateSaleDto,
} from "./sales.types";
import { applySalePatch } from "./sales.helper";

type ActionResult = {
  success: boolean;
  message: string;
  id?: string;
  slug?: string;
};

type SalesStore = {
  sales: Sale[];
  selectedSale: Sale | null;
  total: number;
  page: number;
  limit: number;
  loading: boolean;
  saving: boolean;
  error: string | null;
  lastQuery: SalesQuery;
fetchSales: (query?: SalesQuery) => Promise<void>;
setSelectedSale: (sale: Sale | null) => void;
updateSale: (saleId: string, dto: UpdateSaleDto) => Promise<ActionResult>;
createSale: (dto: CreateSaleDto) => Promise<ActionResult>;

clearError: () => void;
};

const DEFAULT_LIMIT = 20;

const extractErrorMessage = (err: unknown, fallback: string): string => {
  const anyErr = err as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return anyErr?.response?.data?.message ?? anyErr?.message ?? fallback;
};

export const useSalesStore = create<SalesStore>((set, get) => ({
sales: [],
selectedSale: null,
  total: 0,
  page: 1,
  limit: DEFAULT_LIMIT,
  loading: false,
  saving: false,
  error: null,
  lastQuery: { page: 1, limit: DEFAULT_LIMIT },


  fetchSales :async (query={})=>{
    const mergedQuery: SalesQuery ={
        ...get().lastQuery,
        ...query,
        page: query.page ?? get().page ?? 1,
        limit : query.limit ?? get().limit ?? DEFAULT_LIMIT,
    };
    set({ loading: true, error: null, lastQuery: mergedQuery });

    try {
        const res = await SalesApi.getSales(mergedQuery)
        if(!res.status || !res?.data){
            set({
          loading: false,
          error: res?.message || "Failed to load sales",
        });
        return;
        }

        const rows = res.data.data ?? [];
      const meta = res.data.meta ?? {
        page: mergedQuery.page ?? 1,
        limit: mergedQuery.limit ?? DEFAULT_LIMIT,
        total: rows.length,
      };

      set({
        sales: rows,
        total: meta.total ?? rows.length,
        page: meta.page ?? 1,
        limit: meta.limit ?? DEFAULT_LIMIT,
        loading: false,
        error: null,
      });
    } catch (err) {
        set({
        loading: false,
        error: extractErrorMessage(err, "Something went wrong while loading sales"),
      });
    }
  },

  setSelectedSale: (sale) => set({ selectedSale: sale }),


  updateSale: async (saleId, dto) => {
    set({ saving: true, error: null });

    try {
      const res = await SalesApi.updateSale(saleId, dto);

      if (!res?.status || !res?.data?.id) {
        const message = res?.message || "Failed to update sale";
        set({ saving: false, error: message });
        return { success: false, message };
      }

     set((state) => ({
  sales: state.sales.map((item) =>
    item.id === saleId ? applySalePatch(item, dto) : item,
  ),
  selectedSale:
    state.selectedSale?.id === saleId
      ? applySalePatch(state.selectedSale, dto)
      : state.selectedSale,
  saving: false,
  error: null,
}));

      // Re-sync so backend `state` changes (such as disabling or updating dates) are reflected
      await get().fetchSales(get().lastQuery);

      return {
        success: true,
        message: res.message || "Sale saved",
        id: res.data.id,
        slug: res.data.slug,
      };
    } catch (err) {
      const message = extractErrorMessage(err, "Failed to update sale");
      set({ saving: false, error: message });
      return { success: false, message };
    }
  },



  createSale: async (dto) => {
    set({ saving: true, error: null });

    try {
      const res = await SalesApi.createSale(dto);

      if (!res?.status || !res?.data?.id) {
        const message = res?.message || "Failed to create sale";
        set({ saving: false, error: message });
        return { success: false, message };
      }

      const createdId = res.data.id;
      const createdSlug = res.data.slug ?? "";

      const optimisticSale: Sale = {
        id: createdId,
        name: dto.name,
        slug: createdSlug,
        description: dto.description ?? null,
        image: null,
        imageKey: dto.imageKey ?? null,
        discountPercent: dto.discountPercent,
        startsAt: dto.startsAt,
        endsAt: dto.endsAt,
        appliesTo: dto.appliesTo,
        brandIds: dto.brandIds ?? [],
        categoryIds: dto.categoryIds ?? [],
        productIds: dto.productIds ?? [],
        isActive: true,
        state: "SCHEDULED",
        market: dto.market,
      };

      set((state) => ({
        sales: [optimisticSale, ...state.sales],
        total: state.total + 1,
        saving: false,
        error: null,
      }));

      // Refresh from backend so server-computed `state` (e.g. LIVE vs SCHEDULED) and fields stay accurate
      await get().fetchSales(get().lastQuery);

      return {
        success: true,
        message: res.message || "Sale saved",
        id: createdId,
        slug: createdSlug,
      };
    } catch (err) {
      const message = extractErrorMessage(err, "Failed to create sale");
      set({ saving: false, error: message });
      return { success: false, message };
    }
  },






clearError: () => set({ error: null }),

}));