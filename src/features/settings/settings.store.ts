import { create } from "zustand";
import { useAuthStore } from "@/features/auth/auth.store";
import { EditStamp, Policies, SavePageDto, StoreInfo, StorefrontPage, UpdateSiteSettingsPayload, FooterPayload } from "./settings.types";
import { POLICIES_MOCK, STAMPS_MOCK } from "./settings.mock";
import {
  MAX_CONFIRMATION_TIMEOUT_HOURS,
  MAX_RETURN_WINDOW_DAYS,
} from "./settings.helpers";
import { SettingApi } from "./settings.api";

type Result = { success: boolean; message: string };

type SettingsStore = {
  loaded: boolean;
  loading: boolean;
  siteSettingsLoaded: boolean;
  siteSettingsLoading: boolean;
  saving: boolean;
  error: string | null;
  siteSettingsError: string | null;
  storeInfo: StoreInfo | null;
  policies: Policies | null;
  stamps: Record<"storeInfo" | "policies" | "homeBanner", EditStamp> | null;
  pages: StorefrontPage[];
  pagesLoaded: boolean;
  pagesError: string | null;

  fetchSettings: () => Promise<void>;
  fetchSiteSettings: (force?: boolean) => Promise<void>;
  updateSiteSettings: (info: UpdateSiteSettingsPayload | FooterPayload) => Promise<Result>;

  savePolicies: (policies: Policies) => Promise<Result>;
  fetchPages: () => Promise<void>;
  savePage: (dto: SavePageDto, publish: boolean, id?: string) => Promise<Result & { id?: string }>;
  unpublishPage: (id: string) => Promise<Result>;
  deletePage: (id: string) => Promise<Result>;
};

/** The API's own words when it has them (a string, or a list from its field checks). */
const apiMessage = (e: unknown, fallback: string): string => {
  const message = (e as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

const actorName = () => {
  const user = useAuthStore.getState().user;
  return [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Super admin";
};

const stamp = (updatedAt?: string): EditStamp => ({
  updatedBy: actorName(),
  updatedAt: updatedAt || new Date().toISOString(),
});

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  loaded: false,
  loading: false,
  siteSettingsLoaded: false,
  siteSettingsLoading: false,
  saving: false,
  error: null,
  siteSettingsError: null,
  storeInfo: null,
  policies: null,
  stamps: null,
  pages: [],
  pagesLoaded: false,
  pagesError: null,

  // Baaki tabs (mock jab tak unki API na aaye)
  fetchSettings: async () => {
    if (get().loaded) return;
    set({ loading: true, error: null });
    try {
      set({
        policies: POLICIES_MOCK,
        stamps: STAMPS_MOCK,
        loaded: true,
        loading: false,
      });
    } catch (e: any) {
      set({ error: e?.response?.data?.message ?? "Something went wrong", loading: false });
    }
  },

  // Sirf Store Info (Real API)
  fetchSiteSettings: async (force = false) => {
    if (get().siteSettingsLoaded && !force) return;
    set({ siteSettingsLoading: !get().siteSettingsLoaded, siteSettingsError: null });
    try {
      const res = await SettingApi.getSiteSettings();
      set((s) => ({
        storeInfo: res.data,
        stamps: s.stamps
          ? { ...s.stamps, storeInfo: stamp(res.data?.updatedAt) }
          : { ...STAMPS_MOCK, storeInfo: stamp(res.data?.updatedAt) },
        siteSettingsLoaded: true,
        siteSettingsLoading: false,
      }));
    } catch (e: any) {
      set({
        siteSettingsError: e?.response?.data?.message ?? "Couldn't load site settings",
        siteSettingsLoading: false,
      });
    }
  },

updateSiteSettings: async (payload: UpdateSiteSettingsPayload | FooterPayload) => {
  set({ saving: true });
  try {
    const res = await SettingApi.updateSiteSettings(payload);
    set((s) => ({
      storeInfo: res.data ?? s.storeInfo,
      stamps: s.stamps
        ? { ...s.stamps, storeInfo: stamp(res.data?.updatedAt) }
        : s.stamps,
    }));
    return { success: true, message: res.message || "Website info saved" };
  } catch (e: any) {
    return {
      success: false,
      message: e?.response?.data?.message ?? "Couldn't save the website info",
    };
  } finally {
    set({ saving: false });
  }
},

  savePolicies: async (policies) => {
    if (
      policies.returnWindowDays < 0 ||
      policies.returnWindowDays > MAX_RETURN_WINDOW_DAYS ||
      policies.confirmationTimeoutHours < 1 ||
      policies.confirmationTimeoutHours > MAX_CONFIRMATION_TIMEOUT_HOURS
    )
      return { success: false, message: "Check the highlighted fields" };
    set({ saving: true });
    set((s) => ({ policies, stamps: { ...s.stamps!, policies: stamp() }, saving: false }));
    return { success: true, message: "Policies saved. They apply from now on." };
  },

  fetchPages: async () => {
    if (get().pagesLoaded) return;
    set({ pagesError: null });
    try {
      set({ pages: await SettingApi.getPages(), pagesLoaded: true });
    } catch (e) {
      set({ pagesError: apiMessage(e, "Couldn't load the pages") });
    }
  },

  savePage: async (dto, publish, id) => {
    set({ saving: true });
    try {
      const page = get().pages.find((p) => p.id === id);
      const text = { ...dto, title: dto.title.trim(), slug: dto.slug.trim() };
      // A built-in page's address is fixed, so it isn't sent.
      const { slug, ...rest } = text;
      const payload = {
        ...rest,
        ...(page?.isSystem ? {} : { slug }),
        ...(publish ? { status: "PUBLISHED" as const } : {}),
      };
      const { data } = id
        ? await SettingApi.updatePage(id, payload)
        : await SettingApi.createPage(payload);
      set((s) => ({
        pages: id ? s.pages.map((p) => (p.id === id ? data : p)) : [...s.pages, data],
      }));
      return {
        success: true,
        message: publish ? `Published at ${data.path}` : "Draft saved",
        id: data.id,
      };
    } catch (e) {
      return { success: false, message: apiMessage(e, "Couldn't save the page") };
    } finally {
      set({ saving: false });
    }
  },

  unpublishPage: async (id) => {
    set({ saving: true });
    try {
      const { data } = await SettingApi.updatePage(id, { status: "DRAFT" });
      set((s) => ({ pages: s.pages.map((p) => (p.id === id ? data : p)) }));
      return { success: true, message: `${data.title} is no longer on the storefront` };
    } catch (e) {
      return { success: false, message: apiMessage(e, "Couldn't unpublish the page") };
    } finally {
      set({ saving: false });
    }
  },

  deletePage: async (id) => {
    const title = get().pages.find((p) => p.id === id)?.title ?? "Page";
    set({ saving: true });
    try {
      await SettingApi.deletePage(id);
      set((s) => ({ pages: s.pages.filter((p) => p.id !== id) }));
      return { success: true, message: `${title} deleted` };
    } catch (e) {
      return { success: false, message: apiMessage(e, "Couldn't delete the page") };
    } finally {
      set({ saving: false });
    }
  },
}));
