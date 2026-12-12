import { http } from "@/shared/api/http";
import { BannerProductsParams, BannersListParams, CreateBannerDto } from "./banner.types";

export const BannersApi = {
  getBannerProducts: async ({
    brandId,
    search = "",
    page = 1,
    limit = 20,
  }: BannerProductsParams) => {
    console.log("[getBannerProducts] ",brandId)
    const res = await http.get("/admin/banners/products", {
      params: { brandId, search, page, limit },
    });
    console.log("[getBannerProducts] ",res.data)


    return res.data;
  },

  createBanner: async (dto: CreateBannerDto) => {
    const res = await http.post("/admin/banners", dto);
    return res.data;
  },

  getBanners: async ({
    market = "PK",
    page = 1,
    limit = 20,
  }: BannersListParams = {}) => {
    const res = await http.get("/admin/banners", {
      params: { market, page, limit },
    });
    return res.data;
  },


  updateBanner: async (id: string, dto: Partial<CreateBannerDto> & { isActive?: boolean }) => {
  const res = await http.patch(`/admin/banners/${id}`, dto);
  return res.data;
},

deleteBanner: async (bannerId: string) => {
  const res = await http.delete(`/admin/banners/${bannerId}`);
  return res.data;
},

toggleBannerStatus: async (id: string, isActive: boolean) => {
  const res = await http.patch(`/admin/banners/${id}/status`, { isActive });
  return res.data;
},
};