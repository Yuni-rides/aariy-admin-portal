import { http } from "@/shared/api/http";
import { ActiveInActiceCategoryResponse, Category, CategoryField, CreateCategoryDto, CreateParentCategoryResponse, DeleteCategoryResponse, GetCategoriesResponse, UpdateCategoryDto } from "./categories.types";


const STORE_TREE_LIMIT = 100;

/** The store's tree nests children without naming their parent; the category helpers need it. */
const withParents = (list: Category[], parentId: string | null = null): Category[] =>
  list.map((c) => ({ ...c, parentId, children: withParents(c.children ?? [], c.id) }));

export const categoryApi = {
  /** Every active category. For pickers: staff without the category permission can open it too. */
  getStoreTree: async (): Promise<Category[]> => {
    const res = await http.get<{ data?: { data?: Category[] } }>("/store/categories", {
      params: { limit: STORE_TREE_LIMIT },
    });
    return withParents(res.data.data?.data ?? []);
  },

  getCategories: async (

       page?: number,
    limit?: number,
parentId?: string | null
  ): Promise<GetCategoriesResponse> => {


    
      const params = new URLSearchParams();

    params.append("page", String(page));
    params.append("limit", String(limit));

   // 2. Checks for both null AND undefined (and empty string)
    if (parentId) {
      params.append("parentId", parentId);
    }

const res = await http.get<GetCategoriesResponse>(`/admin/categories/tree?${params.toString()}`);

    console.log(res.data,"[Get Categories]")
    return res.data;
  },


  createCategory: async (payload: CreateCategoryDto): Promise<CreateParentCategoryResponse> => {
        console.log( "[create category Payload",payload)

    const res = await http.post<CreateParentCategoryResponse>("admin/categories", payload);

    console.log( "[create category response",res.data)
    return res.data;
  },


    deleteCategory: async (
      categoryId: string 

    ): Promise<DeleteCategoryResponse> => {
    const res = await http.delete<DeleteCategoryResponse>(`/admin/categories/${categoryId.toString()}`,
  
  
  );

    console.log(res.data)
    return res.data;
  },




   activeCategory : async (
      categoryId: string,
      isActive:boolean

    ): Promise<ActiveInActiceCategoryResponse> => {
    const res = await http.patch<ActiveInActiceCategoryResponse>(`/admin/categories/${categoryId.toString()}/status`,
  {
  "isActive": isActive
}
  );

    console.log(res.data)
    return res.data;
  },




  updateCategory: async (
    categoryId:string,
    payload: UpdateCategoryDto): Promise<CreateParentCategoryResponse> => {
          console.log("Edit Category Payload",payload);

    const res = await http.patch<CreateParentCategoryResponse>(`admin/categories/${categoryId.toString()}`, payload);

    console.log(res.data)
    return res.data;
  },



  /** Fields a product in this (last-level) category fills in. GET /admin/categories/:id/fields */
  getCategoryFields: async (categoryId: string): Promise<CategoryField[]> => {
    const res = await http.get<{ status: boolean; message: string; data?: CategoryField[] | { fields?: CategoryField[] } }>(
      `/admin/categories/${categoryId}/fields`,
    );
    const data = res.data?.data;
    return Array.isArray(data) ? data : data?.fields ?? [];
  },
}
