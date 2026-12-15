import { PermissionAction, PermissionModule, Role } from "./roles.types";

/** Super admin always has full access and is not editable. */
export const SUPER_ADMIN_ROLE_ID = "SUPER_ADMIN";

export const ACTIONS: { key: PermissionAction; label: string }[] = [
  { key: "view", label: "View" },
  { key: "create", label: "Create" },
  { key: "edit", label: "Edit" },
  { key: "delete", label: "Delete" },
  { key: "approve", label: "Approve" },
  { key: "publish", label: "Publish" },
  { key: "export", label: "Export" },
  { key: "manage", label: "Manage" },
  
];

/** Modules that decide who can do what, or show personal data. */
export const SENSITIVE_MODULES = new Set(["staff", "roles", "personal_data"]);
/** Modules that move money; keep them to Finance. */
export const MONEY_MODULES = new Set(["refunds", "payouts", "reconciliation"]);

export const permKey = (module: string, action: string) => `${module}.${action}`;

const moduleActions = (mod: PermissionModule) => ACTIONS.map((a) => a.key).filter((a) => mod.actions[a] !== undefined);

/**
 * Toggle one box. Any action needs View (the backend adds it too), so ticking
 * an action adds View, and unticking View clears the whole row.
 */
export function togglePermission(perms: string[], mod: PermissionModule, action: PermissionAction): string[] {
  const set = new Set(perms);
  const key = permKey(mod.key, action);
  if (set.has(key)) {
    if (action === "view") moduleActions(mod).forEach((a) => set.delete(permKey(mod.key, a)));
    else set.delete(key);
  } else {
    set.add(key);
    if (mod.actions.view !== undefined) set.add(permKey(mod.key, "view"));
  }
  return [...set];
}

/** Row checkbox: tick or clear every action of a module (UI only). */
export function setModuleAll(perms: string[], mod: PermissionModule, on: boolean): string[] {
  const set = new Set(perms);
  moduleActions(mod).forEach((a) => (on ? set.add(permKey(mod.key, a)) : set.delete(permKey(mod.key, a))));
  return [...set];
}

export const moduleState = (perms: string[], mod: PermissionModule): "all" | "some" | "none" => {
  const acts = moduleActions(mod);
  const n = acts.filter((a) => perms.includes(permKey(mod.key, a))).length;
  return n === 0 ? "none" : n >= acts.length ? "all" : "some";
};

export const samePermissions = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();

export const roleName = (roles: Pick<Role, "id" | "name">[], id: string) =>
  id === SUPER_ADMIN_ROLE_ID ? "Super admin" : roles.find((r) => r.id === id)?.name ?? "Unknown role";
