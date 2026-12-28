import { http } from "@/shared/api/http";
import {
  FooterPayload,
  PageListResponse,
  PagePayload,
  PageResponse,
  SiteSettingsResponse,
  StorefrontPage,
  UpdateSiteSettingsPayload,
} from "./settings.types";

const PAGES_PER_CALL = 100;

export const SettingApi = {
  getSiteSettings: async (): Promise<SiteSettingsResponse> => {
    const res = await http.get<SiteSettingsResponse>("/store/site-settings");
    return res.data;
  },

  updateSiteSettings: async (
    payload: UpdateSiteSettingsPayload | FooterPayload,
  ): Promise<SiteSettingsResponse> => {
    const res = await http.patch<SiteSettingsResponse>("/admin/site-settings", payload);
    return res.data;
  },

  /** Every page: the list on the left shows them all. */
  getPages: async (): Promise<StorefrontPage[]> => {
    const all: StorefrontPage[] = [];
    for (let page = 1; ; page += 1) {
      const res = await http.get<PageListResponse>("/admin/pages", {
        params: { page, limit: PAGES_PER_CALL },
      });
      const { data, meta } = res.data.data;
      all.push(...data);
      if (!data.length || all.length >= meta.total) return all;
    }
  },

  createPage: async (payload: PagePayload): Promise<PageResponse> => {
    const res = await http.post<PageResponse>("/admin/pages", payload);
    return res.data;
  },

  updatePage: async (id: string, payload: PagePayload): Promise<PageResponse> => {
    const res = await http.patch<PageResponse>(`/admin/pages/${id}`, payload);
    return res.data;
  },

  deletePage: async (id: string): Promise<void> => {
    await http.delete(`/admin/pages/${id}`);
  },
};
