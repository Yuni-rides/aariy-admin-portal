import { create } from "zustand";
import { useAuthStore } from "@/features/auth/auth.store";
import { EditStamp, Policies, SavePageDto, StoreInfo, StorefrontPage, UpdateSiteSettingsPayload } from "./settings.types";
import { PAGES_MOCK, POLICIES_MOCK, STAMPS_MOCK } from "./settings.mock";
import {
  MAX_CONFIRMATION_TIMEOUT_HOURS,
  MAX_RETURN_WINDOW_DAYS,
  SLUG_PATTERN,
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

  fetchSettings: () => Promise<void>;
  fetchSiteSettings: (force?: boolean) => Promise<void>;
  updateSiteSettings: (info: UpdateSiteSettingsPayload) => Promise<Result>;

  savePolicies: (policies: Policies) => Promise<Result>;
  savePage: (dto: SavePageDto, publish: boolean, id?: string) => Promise<Result & { id?: string }>;
  unpublishPage: (id: string) => Promise<Result>;
  deletePage: (id: string) => Promise<Result>;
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

  // Baaki tabs (mock jab tak unki API na aaye)
  fetchSettings: async () => {
    if (get().loaded) return;
    set({ loading: true, error: null });
    try {
      set({
        policies: POLICIES_MOCK,
        stamps: STAMPS_MOCK,
        pages: PAGES_MOCK,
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

updateSiteSettings: async (payload: UpdateSiteSettingsPayload) => {
  set({ saving: true });
  try {
    const res = await SettingApi.updateSiteSettings(payload);
    set((s) => ({
      storeInfo: res.data ?? s.storeInfo,
      stamps: s.stamps
        ? { ...s.stamps, storeInfo: stamp(res.data?.updatedAt) }
        : s.stamps,
    }));
    return { success: true, message: res.message || "Store info saved" };
  } catch (e: any) {
    return {
      success: false,
      message: e?.response?.data?.message ?? "Couldn't save store info",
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

  savePage: async (dto, publish, id) => {
    const pages = get().pages;
    const slug = dto.slug.trim();
    if (!dto.title.trim()) return { success: false, message: "Page title is required" };
    if (!SLUG_PATTERN.test(slug))
      return { success: false, message: "Use lowercase letters, numbers and dashes in the URL slug" };
    if (pages.some((p) => p.slug === slug && p.id !== id))
      return { success: false, message: `/${slug} is already used by another page` };
    if (publish && !dto.content.trim())
      return { success: false, message: "Add content before publishing" };

    set({ saving: true });
    const s = stamp();
    const fields = {
      ...dto,
      title: dto.title.trim(),
      slug,
      updatedBy: s.updatedBy,
      updatedAt: s.updatedAt,
    };
    let pageId = id;
    if (id) {
      set({
        pages: pages.map((p) =>
          p.id === id
            ? {
                ...p,
                ...fields,
                status: publish ? "PUBLISHED" : p.status,
                publishedAt: publish ? s.updatedAt : p.publishedAt,
              }
            : p,
        ),
      });
    } else {
      pageId = `page-${Date.now()}`;
      set({
        pages: [
          ...pages,
          {
            id: pageId,
            ...fields,
            status: publish ? "PUBLISHED" : "DRAFT",
            isSystem: false,
            publishedAt: publish ? s.updatedAt : null,
          },
        ],
      });
    }
    set({ saving: false });
    return { success: true, message: publish ? `Published at /${slug}` : "Draft saved", id: pageId };
  },

  unpublishPage: async (id) => {
    const page = get().pages.find((p) => p.id === id);
    if (!page || page.status !== "PUBLISHED") return { success: false, message: "Page isn't published" };
    set({ saving: true });
    const s = stamp();
    set({
      pages: get().pages.map((p) => (p.id === id ? { ...p, status: "DRAFT", ...s } : p)),
      saving: false,
    });
    return { success: true, message: `${page.title} is no longer on the storefront` };
  },

  deletePage: async (id) => {
    const page = get().pages.find((p) => p.id === id);
    if (!page) return { success: false, message: "Page not found" };
    if (page.isSystem) return { success: false, message: "Policy and contact pages can't be deleted" };
    set({ saving: true });
    set({ pages: get().pages.filter((p) => p.id !== id), saving: false });
    return { success: true, message: `${page.title} deleted` };
  },
}));