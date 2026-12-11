import { http } from "@/shared/api/http";
import { GetCategoriesResponse } from "../categories/categories.types";
import { ApproveProductResponse, GetSellersApiResponse, GetSellersParams, Seller, SellerCounts } from "../sellers/sellers.types";
import { mapApiSellerToUi } from "../sellers/seller.api";
import {  CollectionsQuery, CollectionsResponse, CreateProductResponse, getOneProductResponse, GetProductsResponse, ProductsFilter, RejectProductPayload, RejectProductResponse, SaveProductDto, UpdateProductDto } from "./products.types";


export const ProductApi ={


 getSellers: async (
    params?: GetSellersParams
  ): Promise<{
    status: boolean;
    message: string;
    rows: Seller[];
    meta: { total: number; page: number; limit: number };
    counts?: SellerCounts;
  }> => {

    console.log("[sellerapi][/admin/sellers] run ",)
    const page = Number(params?.page) || 1;
    const limit = Number(params?.limit) || 20;
    const search = params?.search?.trim();

    const res = await http.get<GetSellersApiResponse>("/admin/sellers", {
      params: {
        page,
        limit,
        ...(search ? { search } : {}),
        ...(params?.status ? { status: params.status } : {}),
        ...(params?.tier ? { tier: params.tier } : {}),
      },
    });

    const raw = res.data;
    const rawList = raw.data?.data ?? [];

    return {
      status: raw.status,
      message: raw.message,
      rows: rawList.map(mapApiSellerToUi),
      meta: {
        page: Number(raw.data?.meta?.page) || page,
        limit: Number(raw.data?.meta?.limit) || limit,
        total: Number(raw.data?.meta?.total) || 0,
      },
     
    };
  },


createProduct: async (dto: SaveProductDto): Promise<CreateProductResponse> => {
    console.log(dto)
  const res = await http.post<CreateProductResponse>("/admin/products", dto);
  return res.data;
},
editProduct: async (
  dto: UpdateProductDto,
  productId: string,
): Promise<CreateProductResponse> => {
  console.log("Product id:", productId);
  console.log("Edit Product dto:", JSON.stringify(dto, null, 2));

  try {
    const res = await http.patch<CreateProductResponse>(
      `/admin/products/${productId}`,
      dto,
    );

    console.log("Edit Product response:", res.data);
    return res.data;
  } catch (err: any) {
    console.error("400 Error status:", err?.response?.status);
    console.error("400 Error response body:", JSON.stringify(err?.response?.data, null, 2));
    throw err;
  }
},

getProducts: async (
    page = 1,
    limit = 20,
    filter?: ProductsFilter,
    search?: string,
  ): Promise<GetProductsResponse> => {
    const params: Record<string, string | number> = { page, limit };
    if (filter?.status) params.status = filter.status;
    if (filter?.sellerId) params.sellerId = filter.sellerId;
    if (filter?.categoryId) params.categoryId = filter.categoryId;
    if (search?.trim()) params.search = search.trim();
console.log("Get Products" ,search)
    const res = await http.get<GetProductsResponse>("/admin/products", {
      params,
    });
    console.log("Get Products" ,res.data)

    return res.data;
  },


  getProductById: async (id: string) => {


      const res = await http.get<getOneProductResponse>(`/admin/products/${id}`, 
    );
   return res.data;

},



approveProduct: async (productId: string): Promise<ApproveProductResponse> => {
  const res = await http.post<ApproveProductResponse>(
    `/admin/products/${productId}/approve`,
  );
  return ((res as any)?.data ?? res) as ApproveProductResponse;
},


rejectProduct: async (
  productId: string,
  payload: RejectProductPayload,
): Promise<RejectProductResponse> => {
  const res = await http.post<RejectProductResponse>(
    `/admin/products/${productId}/reject`,
    payload,
  );
  return ((res as any)?.data ?? res) as RejectProductResponse;
},
getCollections: async ({ page = 1, limit = 20, search }: CollectionsQuery = {}): Promise<CollectionsResponse> => {
    const res = await http.get<CollectionsResponse>("admin/collections", {
      params: { page, limit, search: search?.trim() || undefined },
    });
    return res.data;
  },
}


