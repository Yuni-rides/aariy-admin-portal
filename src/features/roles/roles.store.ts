import { create } from "zustand";
import { CreateRoleDto, PermissionAction, PermissionModule, Role } from "./roles.types";
import { apiErrorMessage, mapRole, rolesApi } from "./roles.api";

type Result = { success: boolean; message: string };
type SaveResult = Result & { failedIds?: string[] };

type RolesStore = {
  loaded: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
  roles: Role[];
  /** Rows of the permissions table, from the API. */
  modules: PermissionModule[];

  /** Cached after the first load; pass true to reload from the server. */
  fetchRoles: (force?: boolean) => Promise<void>;
  /** One PUT per changed role. failedIds lists the roles that didn't save. */
  savePermissions: (changes: Record<string, string[]>) => Promise<SaveResult>;
  resetRole: (id: string) => Promise<Result>;
  createRole: (dto: CreateRoleDto) => Promise<Result & { id?: string }>;
  updateRoleDetails: (id: string, dto: { name: string; description?: string }) => Promise<Result>;
  deleteRole: (id: string) => Promise<Result>;


  createPermission: (dto: { key: string; moduleName: string }) => Promise<Result>;
updatePermission: (
  permId: string,
  dto: { key: string; moduleName: string },
) => Promise<Result>;
};

const validName = (roles: Role[], name: string, selfId?: string): string | null => {
  const n = name.trim();
  if (!n) return "Role name is required";
  if (n.length > 40) return "Keep the name under 40 characters";
  if (roles.some((r) => r.id !== selfId && r.name.toLowerCase() === n.toLowerCase()))
    return `A role called "${n}" already exists`;
  return null;
};

export const useRolesStore = create<RolesStore>((set, get) => ({
  loaded: false,
  loading: false,
  saving: false,
  error: null,
  roles: [],
  modules: [],

  fetchRoles: async (force = false) => {
    if (get().loaded && !force) return;
    // Only show "Loading..." the first time; reloads keep the current screen.
    set({ loading: !get().loaded, error: null });
    try {
      const res = await rolesApi.getRoles();
      set({
        roles: (res.data?.roles ?? []).map(mapRole),
        modules: (res.data?.modules ?? []).map((m) => ({
          key: m.key,
          name: m.name,
          actions: m.actions as Partial<Record<PermissionAction, string>>,
        })),
        loaded: true,
        loading: false,
      });
    } catch (e) {
      set({ error: apiErrorMessage(e, "Couldn't load roles"), loading: false });
    }
  },

  savePermissions: async (changes) => {
    const targets = get().roles.filter((r) => changes[r.id] && r.editable);
    if (!targets.length) return { success: true, message: "No changes" };

    set({ saving: true });
    const results = await Promise.allSettled(
      targets.map((r) => rolesApi.saveRole(r.id, { permissions: changes[r.id] })),
    );
    set({ saving: false });

    const failed = targets.filter((_, i) => results[i].status === "rejected");
    const firstError = results.find((r): r is PromiseRejectedResult => r.status === "rejected");

    // The server adds View where needed, so refill from it.
    await get().fetchRoles(true);

    if (!failed.length) {
      return {
        success: true,
        message: targets.length === 1 ? "Permissions saved" : `Permissions saved for ${targets.length} roles`,
      };
    }
    return {
      success: false,
      message: `${failed.map((r) => r.name).join(", ")} not saved: ${apiErrorMessage(firstError?.reason)}`,
      failedIds: failed.map((r) => r.id),
    };
  },

  resetRole: async (id) => {
    const role = get().roles.find((r) => r.id === id);
    if (!role || !role.isSystem || !role.editable) return { success: false, message: "Only built-in roles can be reset" };
    set({ saving: true });
    try {
      const res = await rolesApi.resetRole(id);
      await get().fetchRoles(true);
      return { success: true, message: res.message || `${role.name} reset to default permissions` };
    } catch (e) {
      return { success: false, message: apiErrorMessage(e, "Couldn't reset the role") };
    } finally {
      set({ saving: false });
    }
  },

  createRole: async (dto) => {
    const roles = get().roles;
    const error = validName(roles, dto.name);
    if (error) return { success: false, message: error };

    const name = dto.name.trim();
    const source = roles.find((r) => r.id === dto.copyFromId);

    set({ saving: true });
    try {
      const res = await rolesApi.createRole({
        name,
        description: dto.description?.trim() || undefined,
        permissions: source ? [...source.permissions] : ["dashboard.view"],
      });
      await get().fetchRoles(true);
      const createdId = res.data?.id ?? undefined;
      const created = createdId
        ? get().roles.find((r) => r.id === createdId)
        : get().roles.find((r) => r.name.toLowerCase() === name.toLowerCase());
      return { success: true, message: res.message || `${name} role created`, id: created?.id };
    } catch (e) {
      return { success: false, message: apiErrorMessage(e, "Couldn't create the role") };
    } finally {
      set({ saving: false });
    }
  },

  /** Rename a custom role: PUT with its current permissions plus the new name / description. */
  updateRoleDetails: async (id, dto) => {
    const roles = get().roles;
    const role = roles.find((r) => r.id === id);
    if (!role) return { success: false, message: "Role not found" };
    if (role.isSystem) return { success: false, message: "Built-in roles can't be renamed" };
    const error = validName(roles, dto.name, id);
    if (error) return { success: false, message: error };

    set({ saving: true });
    try {
      const res = await rolesApi.saveRole(id, {
        permissions: role.permissions,
        name: dto.name.trim(),
        description: dto.description?.trim() || undefined,
      });
      await get().fetchRoles(true);
      return { success: true, message: res.message || "Role updated" };
    } catch (e) {
      return { success: false, message: apiErrorMessage(e, "Couldn't update the role") };
    } finally {
      set({ saving: false });
    }
  },

  deleteRole: async (id) => {
    const role = get().roles.find((r) => r.id === id);
    if (!role) return { success: false, message: "Role not found" };
    if (role.isSystem) return { success: false, message: "Built-in roles can't be deleted" };

    set({ saving: true });
    try {
      const res = await rolesApi.deleteRole(id);
      await get().fetchRoles(true);
      return { success: true, message: res.message || `${role.name} role deleted` };
    } catch (e) {
      // 409 "2 staff members have this role. Give them another role first."
      return { success: false, message: apiErrorMessage(e, "Couldn't delete the role") };
    } finally {
      set({ saving: false });
    }
  },






  createPermission: async (dto) => {
  const key = dto.key.trim();
  const moduleName = dto.moduleName.trim();
  if (!key) return { success: false, message: "Permission key is required" };
  if (!moduleName) return { success: false, message: "Module name is required" };

  set({ saving: true });
  try {
    const res = await rolesApi.createPermission({ key, moduleName });
    await get().fetchRoles(true);
    return {
      success: true,
      message: res?.message || "Permission added",
    };
  } catch (e) {
    return {
      success: false,
      message: apiErrorMessage(e, "Couldn't create permission"),
    };
  } finally {
    set({ saving: false });
  }
},

updatePermission: async (permId, dto) => {
  if (!permId) return { success: false, message: "Permission ID is required" };
  const key = dto.key.trim();
  const moduleName = dto.moduleName.trim();
  if (!key) return { success: false, message: "Permission key is required" };
  if (!moduleName) return { success: false, message: "Module name is required" };

  set({ saving: true });
  try {
    const res = await rolesApi.updatePermission(permId, { key, moduleName });
    await get().fetchRoles(true);
    return {
      success: true,
      message: res?.message || "Permission updated",
    };
  } catch (e) {
    return {
      success: false,
      message: apiErrorMessage(e, "Couldn't update permission"),
    };
  } finally {
    set({ saving: false });
  }
},
}));
