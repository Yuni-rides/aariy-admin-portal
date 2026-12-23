import { create } from "zustand";
import {
  Collection,
  CollectionsQuery,
  Product,
  ProductCounts,
  ProductsFilter,
  ProductStatus,
  SaveProductDto,
  UpdateProductDto,
} from "./products.types";
import {
  META_DESCRIPTION_MAX,
  META_TITLE_MAX,
  productSlug,
} from "./products.helpers";
import { ProductApi } from "./product.api";
import { collectionsApi } from "../collections/collections.api";

type Result = { success: boolean; message: string };

/** Names are denormalised on the product row, as the list API will return them. */
type SaveMeta = { sellerName: string; categoryName: string };

const EMPTY_COUNTS: ProductCounts = {
  DRAFT: 0,
  SUBMITTED: 0,
  APPROVED: 0,
  REJECTED: 0,
  ARCHIVED: 0,
  ALL: 0,
};

type StoreProduct = Product;

type ProductsStore = {
  loading: boolean;
  saving: boolean;
  error: string | null;
  allProducts: StoreProduct[];
  /** Current page of the filtered list. */
  products: StoreProduct[];
  /** Total rows matching the filter (all pages). */
  total: number;
  page: number;
  limit: number;
  counts: ProductCounts;
  product: Product | null;


    // collections: Collection[];
    // collectionLoading:boolean;
    // collectionError :string | null;
    // collectionTotal:number;

  // fetchCollections: (query?: CollectionsQuery) => Promise<void>;

  fetchProducts: (
    page?: number,
    limit?: number,
    filter?: ProductsFilter,
    search?: string,
  ) => Promise<void>;
  getProductById: (id: string) => Promise<void>;
  createProduct: (
    dto: SaveProductDto,
    meta: SaveMeta,
  ) => Promise<Result & { id?: string }>;
  updateProduct: (
    id: string,
    dto: UpdateProductDto,
    meta: SaveMeta,
  ) => Promise<Result>;
  approveProduct: (id: string) => Promise<Result>;
  rejectProduct: (id: string, reason: string) => Promise<Result>;
};

const applyFilter = (
  list: StoreProduct[],
  filter?: ProductsFilter,
  search?: string,
) => {
  const q = search?.trim().toLowerCase();
  return list.filter((p) => {
    const matchesStatus = !filter?.status || p.status === filter.status;
    const matchesSeller = !filter?.sellerId || p.sellerId === filter.sellerId;
    const matchesCategory =
      !filter?.categoryId || p.category.id === filter.categoryId;

    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (Array.isArray(p.variants) &&
        p.variants.some((v) => v.sku.toLowerCase().includes(q)));

    return matchesStatus && matchesSeller && matchesCategory && matchesSearch;
  });
};

/**
 * Stand-in for what the backend does on save: checks the meta fields, creates a
 * unique slug for a new product (an existing product keeps its slug), and drops
 * empty meta fields so the storefront uses its defaults.
 */
const checkSeo = (
  dto: UpdateProductDto,
  others: StoreProduct[],
  meta: SaveMeta,
  /** Slug the product already has (edit only); it never changes. */
  currentSlug?: string,
):
  | { error: string }
  | { 
    // seo: Pick<Product, "slug" | "metaTitle" | "metaDescription"> 


  } => {
  const metaTitle = dto.metaTitle?.trim() || undefined;
  const metaDescription =
    dto.metaDescription?.replace(/\s+/g, " ").trim() || undefined;
  const taken = (s: string) => others.some((p) => p.slug === s);

  let slug = currentSlug ?? "";
  if (!slug) {
    // TODO(api): the backend does this; remove once product.api.ts is wired in.
    const base = productSlug(meta.sellerName, dto.name??'') || "product";
    slug = base;
    for (let n = 2; taken(slug); n++) slug = `${base}-${n}`;
  }
  if (metaTitle && metaTitle.length > META_TITLE_MAX) {
    return {
      error: `Meta title must be ${META_TITLE_MAX} characters or fewer`,
    };
  }
  if (metaDescription && metaDescription.length > META_DESCRIPTION_MAX) {
    return {
      error: `Meta description must be ${META_DESCRIPTION_MAX} characters or fewer`,
    };
  }
  return { seo: { slug, metaTitle, metaDescription } };
};

export const useProductsStore = create<ProductsStore>((set, get) => {
  let lastFilter: ProductsFilter | undefined;
  let lastSearch: string | undefined;

  const DEFAULT_LIMIT = 10;

  const source = (): StoreProduct[] =>
    get().allProducts.length ? get().allProducts : [];

  // Mirrors what a paginated API returns: one page of rows plus the total.
  const commit = (
    allProducts: StoreProduct[],
    page = get().page,
    limit = get().limit,
  ) => {
    const filtered = applyFilter(allProducts, lastFilter, lastSearch);
    const lastPage = Math.max(1, Math.ceil(filtered.length / limit));
    const safePage = Math.min(page, lastPage);
    set({
      allProducts,
      products: filtered.slice((safePage - 1) * limit, safePage * limit),
      total: filtered.length,
      page: safePage,
      limit,
    });
  };

  const patch = (id: string, changes: Partial<Product>) =>
    commit(
      source().map((p) =>
        p.id === id ? ({ ...p, ...changes } as StoreProduct) : p,
      ),
    );

  return {
    loading: false,
    saving: false,
    error: null,
    allProducts: [],
    products: [],
    total: 0,
    page: 1,
    limit: DEFAULT_LIMIT,
    counts: EMPTY_COUNTS,
    product: null,

    //   collections: [],
    //   collectionLoading:false,
    //       collectionError : null,
    // collectionTotal:0,


    fetchProducts: async (page = 1, limit = DEFAULT_LIMIT, filter, search) => {
      lastFilter = filter;
      lastSearch = search;
      set({ loading: true, error: null });
      try {
        const res = await ProductApi.getProducts(page, limit, filter, search);

        if (!res?.status || !res?.data) {
          set({
            error: res?.message || "Failed to load products",
            loading: false,
          });
          return;
        }

        const rows = res.data.data ?? [];
        const meta = res.data.meta ?? { page, limit, total: rows.length };

        set({
          products: rows as StoreProduct[],
          total: meta.total ?? rows.length,
          page: meta.page ?? page,
          limit: meta.limit ?? limit,
          counts: res.data.counts ?? EMPTY_COUNTS,
          loading: false,
        });
      } catch (e: any) {
        const message =
          e?.response?.data?.message ?? e?.message ?? "Something went wrong";
        set({ error: message, loading: false });
      }
    },

getProductById: async (id) => {
  set({ loading: true, error: null, product: null });
  try {
    const res = await ProductApi.getProductById(id);

    if (!res?.status || !res?.data) {
      set({
        product: null,
        loading: false,
        error: res?.message || "Product not found",
      });
      return;
    }

    const fetched = res.data;

    set((state) => ({
      product: fetched,
      allProducts: state.allProducts.some((p) => p.id === fetched.id)
        ? state.allProducts.map((p) => (p.id === fetched.id ? fetched : p))
        : state.allProducts,
      loading: false,
      error: null,
    }));
  } catch (e: any) {
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to load product";
    set({
      product: null,
      loading: false,
      error: message,
    });
  }
},

    createProduct: async (dto, meta) => {
      const check = checkSeo(dto, source(), meta);
      if ("error" in check) return { success: false, message: check.error };

      set({ saving: true });
      try {
        const payload = {
          ...dto,
          // ...check.seo,
        };

        const res = await ProductApi.createProduct(payload);

        if (!res?.status || !res?.data?.id) {
          set({ saving: false });
          return {
            success: false,
            message: res?.message || "Failed to save product",
          };
        }

        const createdId = res.data.id;
        const resolvedStatus: ProductStatus =
          res.data.status ??
          (dto as SaveProductDto & { status?: ProductStatus }).status ??
          "APPROVED";

        const newProduct: Product = {
          care:dto.care ??"",
          metaTitle:dto.metaTitle ??"",
          metaDescription:dto.metaDescription ??"",
          dispatchMinDays: dto.dispatchMinDays ?? 0 ,
          dispatchMaxDays:dto.dispatchMaxDays ?? 0,

          ...dto,
          ...meta,
          // ...check.seo,
          sellerId: dto.sellerId ?? (meta as any)?.sellerId ?? "",
          images: [],
          id: createdId,
          // slug: res.data.slug ?? check.seo.slug,
          status: resolvedStatus,
          // publish: resolvedStatus === "APPROVED",
          addedBy: "STAFF",
          rejectionReason: null,
          createdAt: new Date().toISOString(),
          category: {
            id: dto.categoryId,
            name: "",
            path: ""
          },
          variants: [],
          
          stock: 0,
          currency: "",
          sizeChart: {
            id:dto.sizeChartId ??"",
            brandId: undefined,
            name: "",
            unit: "",
            columns: [],
            rows: [],
            createdAt: undefined,
            updatedAt: undefined
          },
          publish:true
        };

        commit([newProduct, ...source()]);

        set({ saving: false });
        return {
          success: true,
          message:
            res.message ||
            (resolvedStatus === "APPROVED"
              ? "Product saved and live"
              : "Draft saved"),
          id: createdId,
        };
      } catch (e: any) {
        set({ saving: false });
        const message =
          e?.response?.data?.message ?? e?.message ?? "Failed to save product";
        return { success: false, message };
      }
    },

    updateProduct: async (id, dto, meta) => {
   try {
       const current = source().find((p) => p.id === id);
   const check = checkSeo(
  dto,
  source().filter((p) => p.id !== id),
  meta,
  current?.slug ?? undefined,
);
      if ("error" in check) return { success: false, message: check.error };
      set({ saving: true });
   const res = await ProductApi.editProduct(dto,id);

        if (!res?.status || !res?.data?.id) {
          set({ saving: false });
          return {
            success: false,
            message: res?.message || "Failed to edit product",
          };
        }



      set({ saving: false });
      return { success: true, message: "Product updated" };
   }  catch (e: any) {
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to update product";
    set({ saving: false, error: message });
    return { success: false, message };
  }
    },

  approveProduct: async (id: string) => {
  set({ saving: true, error: null });
  try {
    const res = await ProductApi.approveProduct(id);

    if (!res?.status) {
      set({ saving: false });
      return {
        success: false,
        message: res?.message || "Failed to approve product",
      };
    }

    const targetId = res.data?.id ?? id;
    const nextStatus: ProductStatus = res.data?.status ?? "APPROVED";

    set((state) => ({
      saving: false,
      product:
        state.product?.id === targetId
          ? {
              ...state.product,
              status: nextStatus,
              publish: nextStatus === "APPROVED",
              rejectionReason: null,
            }
          : state.product,
      allProducts: Array.isArray(state.allProducts)
        ? state.allProducts.map((p) =>
            p.id === targetId
              ? {
                  ...p,
                  status: nextStatus,
                  publish: nextStatus === "APPROVED",
                  rejectionReason: null,
                }
              : p,
          )
        : state.allProducts,
    }));

    return {
      success: true,
      message: res.message || "Product approved",
    };
  } catch (e: any) {
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to approve product";
    set({ saving: false, error: message });
    return { success: false, message };
  }
},
   rejectProduct: async (id: string, reason: string) => {
  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    return {
      success: false,
      message: "Rejection reason is required",
    };
  }

  set({ saving: true, error: null });
  try {
    const res = await ProductApi.rejectProduct(id, { reason: trimmedReason });

    if (!res?.status) {
      set({ saving: false });
      return {
        success: false,
        message: res?.message || "Failed to reject product",
      };
    }

    const targetId = res.data?.id ?? id;
    const nextStatus: ProductStatus = res.data?.status ?? "REJECTED";
    const nextReason = res.data?.rejectionReason ?? trimmedReason;

    set((state) => ({
      saving: false,
      product:
        state.product?.id === targetId
          ? {
              ...state.product,
              status: nextStatus,
              publish: false,
              rejectionReason: nextReason,
            }
          : state.product,
      allProducts: Array.isArray(state.allProducts)
        ? state.allProducts.map((p) =>
            p.id === targetId
              ? {
                  ...p,
                  status: nextStatus,
                  publish: false,
                  rejectionReason: nextReason,
                }
              : p,
          )
        : state.allProducts,
    }));

    return {
      success: true,
      message: res.message || "Product rejected",
    };
  } catch (e: any) {
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to reject product";
    set({ saving: false, error: message });
    return { success: false, message };
  }
},



// fetchCollections: async (query) => {
//     set({ collectionLoading: true, collectionError: null });
//     try {
//       const res = await ProductApi.getCollections(query);
//       set({
//         collections: res.data.data ?? [],
//         collectionTotal: res.data.meta?.total ?? 0,
//         collectionLoading: false,
//       });
//     } catch (e: any) {
//       set({ error: e?.response?.data?.message ?? "Couldn't load collections", loading: false });
//     }
//   },
  };
});