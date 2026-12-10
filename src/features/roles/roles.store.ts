import { create } from "zustand";
import { CreateRoleDto, PermissionMatrix, Role } from "./roles.types";
import { apiErrorMessage, mapRole, rolesApi } from "./roles.api";
import { toPermissionStrings } from "./roles.helpers";

type Result = { success: boolean; message: string };
type SaveResult = Result & { failedIds?: string[] };

type RolesStore = {
  loaded: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
  roles: Role[];

  /** Cached after the first load; pass true to reload from the server. */
  fetchRoles: (force?: boolean) => Promise<void>;
  /** One PUT per changed role. failedIds lists the roles that didn't save. */
  savePermissions: (changes: Record<string, PermissionMatrix>) => Promise<SaveResult>;
  resetRole: (id: string) => Promise<Result>;
  createRole: (dto: CreateRoleDto) => Promise<Result & { id?: string }>;
  updateRoleDetails: (id: string, dto: { name: string; description?: string }) => Promise<Result>;
  deleteRole: (id: string, staffCount: number) => Promise<Result>;
};

const validName = (roles: Role[], name: string, selfId?: string): string | null => {
  const n = name.trim();
  if (!n) return "Role name is required";
  if (n.length > 40) return "Keep the name under 40 characters";
  if (n.toLowerCase() === "super admin") return "Super admin is reserved";
  if (roles.some((r) => r.id !== selfId && r.name.toLowerCase() === n.toLowerCase()))
    return "A role with this name already exists";
  return null;
};

export const useRolesStore = create<RolesStore>((set, get) => ({
  loaded: false,
  loading: false,
  saving: false,
  error: null,
  roles: [],

  fetchRoles: async (force = false) => {
    if (get().loaded && !force) return;
    // Only show "Loading..." the first time; reloads keep the current screen.
    set({ loading: !get().loaded, error: null });
    try {
      const res = await rolesApi.getRoles();
      set({ roles: res.data.roles.map(mapRole), loaded: true, loading: false });
    } catch (e) {
      set({ error: apiErrorMessage(e, "Couldn't load roles"), loading: false });
    }
  },

  savePermissions: async (changes) => {
    const targets = get().roles.filter((r) => changes[r.id] && r.editable);
    if (!targets.length) return { success: true, message: "No changes" };

    set({ saving: true });
    const results = await Promise.allSettled(
      targets.map((r) =>
        rolesApi.savePermissions(r.id, {
          permissions: toPermissionStrings(changes[r.id], r.unknownPermissions),
        }),
      ),
    );
    set({ saving: false });

    const failed = targets.filter((_, i) => results[i].status === "rejected");
    const firstError = results.find((r): r is PromiseRejectedResult => r.status === "rejected");

    // The server is the source of truth for permissions, counts and summaries.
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
    if (!role || !role.isSystem || !role.editable)
      return { success: false, message: "Only built-in roles can be reset" };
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
    const permissions = source
      ? toPermissionStrings(source.permissions, source.unknownPermissions)
      : ["dashboard.view"];

    set({ saving: true });
    try {
      const res = await rolesApi.createRole({
        name,
        description: dto.description?.trim() || undefined,
        permissions,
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

  // ── Endpoints not provided yet: local only, lost on the next reload ──
  updateRoleDetails: async (id, dto) => {
    const roles = get().roles;
    const role = roles.find((r) => r.id === id);
    if (!role) return { success: false, message: "Role not found" };
    if (role.isSystem) return { success: false, message: "Built-in roles can't be renamed" };
    const error = validName(roles, dto.name, id);
    if (error) return { success: false, message: error };
    // TODO(api): await rolesApi.updateRole(id, dto);
    set({
      roles: roles.map((r) =>
        r.id === id ? { ...r, name: dto.name.trim(), description: dto.description?.trim() || undefined } : r,
      ),
    });
    return { success: true, message: "Role updated" };
  },

  deleteRole: async (id, staffCount) => {
    const role = get().roles.find((r) => r.id === id);
    if (!role) return { success: false, message: "Role not found" };
    if (role.isSystem) return { success: false, message: "Built-in roles can't be deleted" };
    if (staffCount > 0)
      return { success: false, message: `${staffCount} staff still have this role. Move them to another role first.` };
    // TODO(api): await rolesApi.deleteRole(id);
    set({ roles: get().roles.filter((r) => r.id !== id) });
    return { success: true, message: `${role.name} role deleted` };
  },
}));