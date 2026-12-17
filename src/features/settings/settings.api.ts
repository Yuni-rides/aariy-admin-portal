import { http } from "@/shared/api/http";
import {  SiteSettingsResponse, StoreInfo, UpdateSiteSettingsPayload } from "./settings.types";

export const SettingApi = {
getSiteSettings: async (): Promise<SiteSettingsResponse> => {
    const res = await http.get<SiteSettingsResponse>("/store/site-settings");
    return res.data;
  },

updateSiteSettings: async (payload: UpdateSiteSettingsPayload): Promise<SiteSettingsResponse> => {
  const res = await http.patch<SiteSettingsResponse>("/admin/site-settings", payload);
  return res.data;
},

  
};