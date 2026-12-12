import { Product } from "@/features/products/products.types";
import { create } from "zustand";
import { AdminBannerItem, BannerProductsParams, BannersListParams, CreateBannerDto, EditStamp } from "./banner.types";
import { useAuthStore } from "@/features/auth/auth.store";
import { BannersApi } from "./banner.api";

type Result = { success: boolean; message: string };

type BannerStore = {
  loaded: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
 



  // Banner products by brandId
  bannerProducts: Product[];
  bannerProductsTotal: number;
  bannerProductsPage: number;
  bannerProductsLimit: number;
  loadingBannerProducts: boolean;
  bannerProductsError: string | null;



  // / Store type mein add karein:
banners: AdminBannerItem[];
bannersMeta: { page: number; limit: number; total: number };
loadingBanners: boolean;
bannersError: string | null;






  fetchBanners: (params?: BannersListParams) => Promise<Result>;

  fetchBannerProducts: (query: BannerProductsParams) => Promise<Result>;
  clearBannerProducts: () => void;

  createBanner: (dto: CreateBannerDto) => Promise<Result & { id?: string }>;
  updateBanner: (id: string, dto: Partial<CreateBannerDto> & { isActive?: boolean }) => Promise<Result>;
  deleteBanner: (bannerId: string) => Promise<Result>;
  toggleBannerStatus: (id: string, currentActive: boolean) => Promise<Result>;
};
// const actorName = () => {
//   const user = useAuthStore.getState().user;
//   return [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Super admin";
// };
// const stamp = (): EditStamp => ({ updatedBy: actorName(), updatedAt: new Date().toISOString() });


export const useBannerStore = create<BannerStore>((set, get) => ({
  loaded: false,
  loading: false, 
  saving: false,
  error: null,
  storeInfo: null,
  policies: null,
  stamps: null,
  pages: [],
  homeBanner: null,




  bannerProducts: [],
  bannerProductsTotal: 0,
  bannerProductsPage: 1,
  bannerProductsLimit: 20,
  loadingBannerProducts: false,
  bannerProductsError: null,


    // Store initial state:
banners: [],
bannersMeta: { page: 1, limit: 20, total: 0 },
loadingBanners: false,
bannersError: null,


  

fetchBannerProducts: async (query: BannerProductsParams): Promise<Result> => {
  const { brandId, search = "", page = 1, limit = 20 } = query;

  if (!brandId) {
    set({
      bannerProducts: [],
      bannerProductsTotal: 0,
      loadingBannerProducts: false,
      bannerProductsError: null,
    });
    return { success: true, message: "Cleared brand products" };
  }

  set({ loadingBannerProducts: true, bannerProductsError: null });

  try {
    const res = await BannersApi.getBannerProducts({
      brandId,
      search,
      page,
      limit,
    });

    if (!res?.status || !res?.data) {
      const message = res?.message || "Failed to load brand products";
      set({
        bannerProducts: [],
        bannerProductsTotal: 0,
        bannerProductsError: message,
        loadingBannerProducts: false,
      });
      return { success: false, message };
    }

    const raw = res.data?.data ?? res.data;
    const rows = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.data)
        ? raw.data
        : [];
    const meta = res.data?.meta ?? raw?.meta;

    set({
      bannerProducts: rows,
      bannerProductsTotal: meta?.total ?? rows.length,
      loadingBannerProducts: false,
      bannerProductsError: null,
    });

    return {
      success: true,
      message: res?.message || "Brand products loaded",
    };
  } catch (e: any) {
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to load brand products";
    set({
      bannerProducts: [],
      bannerProductsTotal: 0,
      bannerProductsError: message,
      loadingBannerProducts: false,
    });
    return { success: false, message };
  }
},
  clearBannerProducts: () => {
    set({
      bannerProducts: [],
      bannerProductsTotal: 0,
      bannerProductsPage: 1,
      bannerProductsError: null,
      loadingBannerProducts: false,
    });
  },


  createBanner: async (dto) => {
  set({ saving: true, error: null });

  try {
    const res = await BannersApi.createBanner(dto);
    const created = res?.data?.data ?? res?.data;

    set({ saving: false });

    return {
      success: true,
      message: res?.message ?? res?.data?.message ?? "Banner created",
      id: created?.id,
    };
  } catch (e: any) {
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to create banner";
    set({ saving: false, error: message });
    return { success: false, message };
  }
},







fetchBanners: async ({ market = "PK", page = 1, limit = 20 } = {}) => {
  set({ loadingBanners: true, bannersError: null });

  try {
    const res = await BannersApi.getBanners({ market, page, limit });
    const inner = res?.data?.data ?? res?.data ?? res;

    const list: AdminBannerItem[] = Array.isArray(inner?.data)
      ? inner.data
      : Array.isArray(inner?.items)
        ? inner.items
        : Array.isArray(inner)
          ? inner
          : [];

    const meta = {
      page: inner?.meta?.page ?? page,
      limit: inner?.meta?.limit ?? limit,
      total: inner?.meta?.total ?? list.length,
    };

    set({
      banners: list,
      bannersMeta: meta,
      loadingBanners: false,
      bannersError: null,
    });

    return { success: true, message: res?.message ?? "Banners loaded" };
  } catch (e: any) {
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to load banners";
    set({
      banners: [],
      loadingBanners: false,
      bannersError: message,
    });
    return { success: false, message };
  }


},
  

updateBanner: async (id, dto) => {
  set({ saving: true, error: null });
  try {
    const res = await BannersApi.updateBanner(id, dto);
    set({ saving: false });
    return {
      success: true,
      message: res?.message ?? res?.data?.message ?? "Banner updated",
    };
  } catch (e: any) {
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to update banner";
    set({ saving: false, error: message });
    return { success: false, message };
  }
},
deleteBanner: async (bannerId) => {
  set({ saving: true, error: null });

  try {
    const res = await BannersApi.deleteBanner(bannerId);

    set((s) => ({
      banners: s.banners.filter((b) => b.id !== bannerId),
      bannersMeta: {
        ...s.bannersMeta,
        total: Math.max(0, s.bannersMeta.total - 1),
      },
      saving: false,
    }));

    return {
      success: true,
      message: res?.message ?? res?.data?.message ?? "Banner deleted",
    };
  } catch (e: any) {
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to delete banner";
    set({ saving: false, error: message });
    return { success: false, message };
  }
},



toggleBannerStatus: async (id, currentActive) => {
  const nextActive = !currentActive;
  set({ saving: true, error: null });

  try {
    const res = await BannersApi.toggleBannerStatus(id, nextActive);

    set((s) => ({
      banners: s.banners.map((b) =>
        b.id === id
          ? {
              ...b,
              isActive: nextActive,
              live: nextActive,
            }
          : b,
      ),
      saving: false,
    }));

    return {
      success: true,
      message:
        res?.message ??
        res?.data?.message ??
        `Banner marked ${nextActive ? "active" : "inactive"}`,
    };
  } catch (e: any) {
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to update banner status";
    set({ saving: false, error: message });
    return { success: false, message };
  }
},

}));
