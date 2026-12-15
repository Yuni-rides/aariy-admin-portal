import { http } from "@/shared/api/http";
import { ApiRole, CreateRoleApiDto, PermissionFormDto, Role, RoleActionResponse, RolesResponse, SaveRoleDto } from "./roles.types";

export const mapRole = (r: ApiRole): Role => ({
  // Built-in roles come with id: null; their key is what the API paths use.
  id: r.id ?? r.role,
  key: r.role,
  name: r.name,
  description: r.description || undefined,
  isSystem: r.builtIn,
  editable: r.editable,
  permissions: r.permissions ?? [],
  permissionCount: r.permissionCount ?? r.permissions?.length ?? 0,
  summary: r.summary,
  staffCount: r.staffCount ?? 0,
});

export const apiErrorMessage = (e: any, fallback = "Something went wrong") => {
  const msg = e?.response?.data?.message ?? e?.message ?? fallback;
  return Array.isArray(msg) ? msg.join(", ") : String(msg);
};

/** Needs roles.view to read and roles.manage to change. :role is a built-in key or a custom role's id. */
export const rolesApi = {
  getRoles: async (): Promise<RolesResponse> => {
    const res = await http.get<RolesResponse>("/admin/roles");
    return res.data;
  },

  /** The backend adds View to any module with another action ticked. */
  saveRole: async (id: string, payload: SaveRoleDto): Promise<RoleActionResponse> => {
    const res = await http.put<RoleActionResponse>(`/admin/roles/${encodeURIComponent(id)}`, payload);
    return res.data;
  },

  /** Built-in roles only. */
  resetRole: async (id: string): Promise<RoleActionResponse> => {
    const res = await http.post<RoleActionResponse>(`/admin/roles/${encodeURIComponent(id)}/reset`);
    return res.data;
  },

  createRole: async (payload: CreateRoleApiDto): Promise<RoleActionResponse> => {
    const res = await http.post<RoleActionResponse>("/admin/roles", payload);
    return res.data;
  },

  /** Custom roles only; 409 while staff still have it. */
  deleteRole: async (id: string): Promise<RoleActionResponse> => {
    const res = await http.delete<RoleActionResponse>(`/admin/roles/${encodeURIComponent(id)}`);
    return res.data;
  },


  createPermission: (dto: PermissionFormDto) =>
  http.post("/admin/permissions", dto).then((r) => r.data),

updatePermission: (permId: string, dto: PermissionFormDto) =>
  http.patch(`/admin/permissions/${permId}`, dto).then((r) => r.data),
};
