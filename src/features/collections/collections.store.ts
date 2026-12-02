import { create } from "zustand";
import { AUTH_BYPASS } from "@/features/auth/auth.mock";
import { collectionRequestsApi, collectionsApi } from "./collections.api";
import { apiError, collectionSlug, isAlreadyDecided } from "./collections.helpers";
import { COLLECTION_REQUESTS_MOCK, COLLECTIONS_MOCK } from "./collections.mock";
import {
  ApproveRequestDto,
  Collection,
  CollectionRequest,
  CollectionRequestsFilter,
  CollectionsFilter,
  PageMeta,
  RequestCounts,
  SaveCollectionDto,
} from "./collections.types";

type Result = { success: boolean; message: string };

type CollectionsStore = {
  // Collections
  collections: Collection[];
  meta: PageMeta;
  loading: boolean;
  saving: boolean;
  fetchCollections: (filter: CollectionsFilter) => Promise<void>;
  /** Market's collections for the "add to existing" dropdown (not paged on screen). */
  fetchCollectionOptions: (market?: Collection["market"]) => Promise<Collection[]>;
  createCollection: (dto: SaveCollectionDto) => Promise<Result>;
  updateCollection: (id: string, dto: SaveCollectionDto) => Promise<Result>;
  deleteCollection: (id: string) => Promise<Result>;

  // Collection requests
  requests: CollectionRequest[];
  requestsMeta: PageMeta;
  counts: RequestCounts;
  loadingRequests: boolean;
  fetchRequests: (filter: CollectionRequestsFilter) => Promise<void>;
  /** `stale` = another admin already decided it; refresh the list. */
  approveRequest: (id: string, dto: ApproveRequestDto) => Promise<Result & { stale?: boolean }>;
  rejectRequest: (id: string, reason: string) => Promise<Result & { stale?: boolean }>;
};

// ---- Local stand-in used only with AUTH_BYPASS (no backend) ----
let mockCollections = [...COLLECTIONS_MOCK];
let mockRequests = [...COLLECTION_REQUESTS_MOCK];

const mockListCollections = (f: CollectionsFilter) => {
  const q = f.search?.trim().toLowerCase();
  const all = mockCollections
    .filter(
      (c) =>
        (!f.market || c.market === f.market) &&
        (f.isActive === undefined || c.isActive === f.isActive) &&
        (!q || c.name.toLowerCase().includes(q) || c.slug.includes(q)),
    )
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  const page = f.page ?? 1;
  const limit = f.limit ?? 20;
  return { data: all.slice((page - 1) * limit, page * limit), meta: { page, limit, total: all.length } };
};

const mockCounts = (): RequestCounts => ({
  PENDING: mockRequests.filter((r) => r.status === "PENDING").length,
  APPROVED: mockRequests.filter((r) => r.status === "APPROVED").length,
  REJECTED: mockRequests.filter((r) => r.status === "REJECTED").length,
});

export const useCollectionsStore = create<CollectionsStore>((set, get) => ({
  collections: [],
  meta: { page: 1, limit: 20, total: 0 },
  loading: false,
  saving: false,

  requests: [],
  requestsMeta: { page: 1, limit: 20, total: 0 },
  counts: { PENDING: 0, APPROVED: 0, REJECTED: 0 },
  loadingRequests: false,

  fetchCollections: async (filter) => {
    set({ loading: true });
    try {
      const { data, meta } = AUTH_BYPASS ? mockListCollections(filter) : (await collectionsApi.list(filter)).data;
      set({ collections: data ?? [], meta, loading: false });
    } catch (e) {
      set({ loading: false });
      throw new Error(apiError(e, "Could not load collections"));
    }
  },

  fetchCollectionOptions: async (market) => {
    try {
      const filter = { market, page: 1, limit: 100 };
      return AUTH_BYPASS ? mockListCollections(filter).data : ((await collectionsApi.list(filter)).data?.data ?? []);
    } catch {
      return [];
    }
  },

  createCollection: async (dto) => {
    set({ saving: true });
    try {
      if (AUTH_BYPASS) {
        const slug = dto.slug || collectionSlug(dto.name ?? "");
        const market = dto.market ?? "PK";
        if (mockCollections.some((c) => c.slug === slug && c.market === market))
          throw new Error(`Slug "${slug}" is already used by another collection`);
        const now = new Date().toISOString();
        mockCollections = [
          ...mockCollections,
          {
            id: `col-${Date.now()}`,
            name: dto.name ?? "",
            slug,
            description: dto.description ?? null,
            image: null,
            imageKey: dto.imageKey ?? null,
            isActive: dto.isActive ?? true,
            sortOrder: dto.sortOrder ?? 0,
            metaTitle: dto.metaTitle ?? null,
            metaDescription: dto.metaDescription ?? null,
            market,
            requestedBySellerId: null,
            productCount: 0,
            createdAt: now,
            updatedAt: now,
          },
        ];
        set({ saving: false });
        return { success: true, message: "Collection saved" };
      }
      const res = await collectionsApi.create(dto);
      set({ saving: false });
      return { success: true, message: res.message || "Collection saved" };
    } catch (e) {
      set({ saving: false });
      return { success: false, message: apiError(e, "Could not save the collection") };
    }
  },

  updateCollection: async (id, dto) => {
    set({ saving: true });
    try {
      if (AUTH_BYPASS) {
        mockCollections = mockCollections.map((c) =>
          c.id === id
            ? ({ ...c, ...dto, market: c.market, updatedAt: new Date().toISOString() } as Collection)
            : c,
        );
        set({ saving: false });
        return { success: true, message: "Collection saved" };
      }
      const res = await collectionsApi.update(id, dto);
      set({ saving: false });
      return { success: true, message: res.message || "Collection saved" };
    } catch (e) {
      set({ saving: false });
      return { success: false, message: apiError(e, "Could not save the collection") };
    }
  },

  deleteCollection: async (id) => {
    set({ saving: true });
    try {
      if (AUTH_BYPASS) mockCollections = mockCollections.filter((c) => c.id !== id);
      const message = AUTH_BYPASS ? "Collection deleted" : (await collectionsApi.remove(id)).message;
      set({ saving: false, collections: get().collections.filter((c) => c.id !== id) });
      return { success: true, message: message || "Collection deleted" };
    } catch (e) {
      set({ saving: false });
      return { success: false, message: apiError(e, "Could not delete the collection") };
    }
  },

  fetchRequests: async (filter) => {
    set({ loadingRequests: true });
    try {
      if (AUTH_BYPASS) {
        const q = filter.search?.trim().toLowerCase();
        const all = mockRequests
          .filter(
            (r) =>
              (!filter.status || r.status === filter.status) &&
              (!q || r.name.toLowerCase().includes(q) || r.seller.name.toLowerCase().includes(q)),
          )
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        const page = filter.page ?? 1;
        const limit = filter.limit ?? 20;
        set({
          requests: all.slice((page - 1) * limit, page * limit),
          requestsMeta: { page, limit, total: all.length },
          counts: mockCounts(),
          loadingRequests: false,
        });
        return;
      }
      const { data } = await collectionRequestsApi.list(filter);
      set({ requests: data?.data ?? [], requestsMeta: data.meta, counts: data.counts, loadingRequests: false });
    } catch (e) {
      set({ loadingRequests: false });
      throw new Error(apiError(e, "Could not load collection requests"));
    }
  },

  approveRequest: async (id, dto) => {
    set({ saving: true });
    try {
      if (AUTH_BYPASS) {
        const req = mockRequests.find((r) => r.id === id)!;
        let collection: CollectionRequest["collection"];
        if ("collectionId" in dto) {
          const c = mockCollections.find((x) => x.id === dto.collectionId)!;
          collection = { id: c.id, name: c.name, slug: c.slug };
          mockCollections = mockCollections.map((x) =>
            x.id === c.id ? { ...x, productCount: x.productCount + req.productCount } : x,
          );
        } else {
          const name = dto.name || req.name;
          const c: Collection = {
            id: `col-${Date.now()}`,
            name,
            slug: dto.slug || collectionSlug(name),
            description: dto.description ?? req.description,
            image: null,
            imageKey: dto.imageKey ?? null,
            isActive: dto.isActive ?? true,
            sortOrder: dto.sortOrder ?? 0,
            metaTitle: null,
            metaDescription: null,
            market: req.market ?? "PK",
            requestedBySellerId: req.seller.id,
            productCount: req.productCount,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          mockCollections = [...mockCollections, c];
          collection = { id: c.id, name: c.name, slug: c.slug };
        }
        mockRequests = mockRequests.map((r) =>
          r.id === id ? { ...r, status: "APPROVED", collection, decidedAt: new Date().toISOString() } : r,
        );
        set({ saving: false });
        return { success: true, message: "Request approved; the vendor was emailed" };
      }
      const res = await collectionRequestsApi.approve(id, dto);
      set({ saving: false });
      return { success: true, message: res.message || "Request approved; the vendor was emailed" };
    } catch (e) {
      set({ saving: false });
      return { success: false, stale: isAlreadyDecided(e), message: apiError(e, "Could not approve the request") };
    }
  },

  rejectRequest: async (id, reason) => {
    set({ saving: true });
    try {
      if (AUTH_BYPASS) {
        mockRequests = mockRequests.map((r) =>
          r.id === id ? { ...r, status: "REJECTED", rejectionReason: reason, decidedAt: new Date().toISOString() } : r,
        );
        set({ saving: false });
        return { success: true, message: "Request rejected; the vendor was emailed the reason" };
      }
      const res = await collectionRequestsApi.reject(id, reason);
      set({ saving: false });
      return { success: true, message: res.message || "Request rejected; the vendor was emailed the reason" };
    } catch (e) {
      set({ saving: false });
      return { success: false, stale: isAlreadyDecided(e), message: apiError(e, "Could not reject the request") };
    }
  },
}));
