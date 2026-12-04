import { http } from "@/shared/api/http";
import {
  ApiRole,
  CreateRoleApiDto,
  Role,
  RoleActionResponse,
  RolesResponse,
  SaveRolePermissionsDto,
} from "./roles.types";
import { fromPermissionStrings } from "./roles.helpers";

export const mapRole = (r: ApiRole): Role => {
  const { matrix, unknown } = fromPermissionStrings(r.permissions ?? []);
  return {
    // Built-in roles come with id: null; their key is what the API paths use.
    id: r.id ?? r.role,
    key: r.role,
    name: r.name,
    description: r.description || undefined,
    isSystem: r.builtIn,
    editable: r.editable,
    permissions: matrix,
    unknownPermissions: unknown,
    staffCount: r.staffCount ?? 0,
    summary: r.summary,
  };
};

export const apiErrorMessage = (e: any, fallback = "Something went wrong") => {
  const msg = e?.response?.data?.message ?? e?.message ?? fallback;
  return Array.isArray(msg) ? msg.join(", ") : String(msg);
};

export const rolesApi = {
  getRoles: async (): Promise<RolesResponse> => {
    const res = await http.get<RolesResponse>("admin/roles");
    return res.data;
  },

  savePermissions: async (id: string, payload: SaveRolePermissionsDto): Promise<RoleActionResponse> => {
    const res = await http.put<RoleActionResponse>(`admin/roles/${encodeURIComponent(id)}`, payload);
    return res.data;
  },

  resetRole: async (id: string): Promise<RoleActionResponse> => {
    const res = await http.post<RoleActionResponse>(`admin/roles/${encodeURIComponent(id)}/reset`);
    return res.data;
  },

  createRole: async (payload: CreateRoleApiDto): Promise<RoleActionResponse> => {
    const res = await http.post<RoleActionResponse>("admin/roles", payload);
    return res.data;
  },
};