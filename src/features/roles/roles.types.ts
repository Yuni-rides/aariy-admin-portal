/** Columns of the permissions table, in order. A module only has some of them. */
export type PermissionAction = "view" | "create" | "edit" | "delete" | "approve" | "publish" | "export" | "manage";

/** A row of the permissions table, from GET /admin/roles `modules`. */
export type PermissionModule = {
  key: string;
  name: string;
  /** action → what it allows (tooltip). Missing actions show "—". */
  actions: Partial<Record<PermissionAction, string>>;
};

export type Role = {
  /** Built-in roles: the role key (CSR, ADMIN…). Custom roles: the server id. Used in API paths and staff dropdowns. */
  id: string;
  /** API "role": SUPER_ADMIN | ADMIN | … | CUSTOM */
  key: string;
  name: string;
  description?: string;
  /** Built-in roles can't be renamed or deleted, only their permissions changed or reset. */
  isSystem: boolean;
  /** False for Super admin: its permissions can't be changed. */
  editable: boolean;
  /** "module.action" keys, e.g. "products.approve". */
  permissions: string[];
  permissionCount: number;
  summary?: string;
  staffCount: number;
};

export type CreateRoleDto = {
  name: string;
  description?: string;
  /** Start from another role's permissions. */
  copyFromId?: string | null;
};

// ── API shapes ──────────────────────────────────────────
export type ApiRole = {
  id: string | null;
  role: string;
  name: string;
  description: string | null;
  builtIn: boolean;
  editable: boolean;
  permissions: string[];
  permissionCount: number;
  summary: string;
  staffCount: number;
};

export type ApiModule = {
  key: string;
  name: string;
  actions: Record<string, string>;
};

export type RolesResponse = {
  status: boolean;
  code: string;
  message: string;
  data: { roles: ApiRole[]; modules: ApiModule[] };
};

/** PUT /admin/roles/:role. name / description only for custom roles (rename). */
export type SaveRoleDto = { permissions: string[]; name?: string; description?: string };

export type CreateRoleApiDto = {
  name: string;
  description?: string;
  permissions: string[];
};

export type RoleActionResponse = {
  status: boolean;
  code: string;
  message: string;
  data?: (Partial<ApiRole> & { deleted?: boolean }) | null;
};


export type PermissionFormDto = {
  key: string;
  moduleName: string;
};
