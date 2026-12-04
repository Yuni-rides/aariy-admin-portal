export type PermissionAction =
  | "VIEW"
  | "CREATE"
  | "EDIT"
  | "DELETE"
  | "APPROVE"
  | "PUBLISH"
  | "EXPORT"
  | "MANAGE";

/** One per sidebar item; the sidebar and every API call follow these permissions. */
export type ModuleKey =
  | "DASHBOARD"
  | "CATEGORIES"
  | "SELLERS"
  | "PRODUCTS"
  | "USERS"
  | "ORDERS"
  | "REFUNDS"
  | "SUPPORT"
  | "PAYOUTS"
  | "RECONCILIATION"
  | "REPORTS"
  | "TIERS"
  | "STAFF"
  | "ROLES"
  | "AUDIT_LOG"
  | "PERSONAL_DATA"
  | "SETTINGS";

export type PermissionMatrix = Partial<Record<ModuleKey, PermissionAction[]>>;

export type Role = {
  /** Built-in roles: the role key (CSR, ADMIN…). Custom roles: the server uuid. Used in API paths. */
  id: string;
  /** API "role": SUPER_ADMIN | ADMIN | … | CUSTOM */
  key: string;
  name: string;
  description?: string;
  /** Built-in roles can't be renamed or deleted, only their permissions changed or reset. */
  isSystem: boolean;
  /** False for Super admin: its permissions can't be changed. */
  editable: boolean;
  permissions: PermissionMatrix;
  /** Permission strings this UI doesn't know yet; sent back unchanged so a save never drops them. */
  unknownPermissions: string[];
  staffCount: number;
  summary?: string;
  updatedBy?: string | null;
  updatedAt?: string | null;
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

export type SaveRolePermissionsDto = { permissions: string[] };

export type CreateRoleApiDto = {
  name: string;
  description?: string;
  permissions: string[];
};

export type RoleActionResponse = {
  status: boolean;
  code: string;
  message: string;
  data?: Partial<ApiRole> | null;
};