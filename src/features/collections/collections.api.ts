import { http } from "@/shared/api/http";
import {
  ApiResponse,
  ApproveRequestDto,
  Collection,
  CollectionRequest,
  CollectionRequestsFilter,
  CollectionsFilter,
  PageMeta,
  RequestCounts,
  SaveCollectionDto,
} from "./collections.types";

const query = (params: Record<string, string | number | boolean | undefined>) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") q.append(k, String(v));
  });
  return q.toString();
};

/** Needs "Products moderate" in the staff role, otherwise 403. */
export const collectionsApi = {
  list: async (f: CollectionsFilter = {}) => {
    const res = await http.get<ApiResponse<{ data: Collection[]; meta: PageMeta }>>(
      `/admin/collections?${query({ ...f, search: f.search?.trim() })}`,
    );

    console.log("[Get Collections]",res.data)
    return res.data;
  },

  get: async (id: string) => {
    const res = await http.get<ApiResponse<Collection>>(`/admin/collections/${id}`);
    return res.data;
  },

  create: async (dto: SaveCollectionDto) => {
    const res = await http.post<ApiResponse<{ id: string; slug: string }>>("/admin/collections", dto);
    return res.data;
  },

  update: async (id: string, dto: SaveCollectionDto) => {
    const res = await http.patch<ApiResponse<{ id: string; slug: string }>>(`/admin/collections/${id}`, dto);
    return res.data;
  },

  remove: async (id: string) => {
    const res = await http.delete<ApiResponse<{ id: string; deleted: boolean }>>(`/admin/collections/${id}`);
    return res.data;
  },
};

export const collectionRequestsApi = {
  list: async (f: CollectionRequestsFilter = {}) => {
    const res = await http.get<ApiResponse<{ data: CollectionRequest[]; meta: PageMeta; counts: RequestCounts }>>(
      `/admin/collection-requests?${query({ ...f, search: f.search?.trim() })}`,
    );
    return res.data;
  },

  approve: async (id: string, dto: ApproveRequestDto) => {
    const res = await http.post<
      ApiResponse<{ id: string; status: "APPROVED"; collection: { id: string; name: string; slug: string }; productsAdded: number }>
    >(`/admin/collection-requests/${id}/approve`, dto);
    return res.data;
  },

  reject: async (id: string, reason: string) => {
    const res = await http.post<ApiResponse<{ id: string; status: "REJECTED"; reason: string }>>(
      `/admin/collection-requests/${id}/reject`,
      { reason },
    );
    return res.data;
  },
};
