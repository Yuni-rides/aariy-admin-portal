import { useCallback } from "react";
import { useAuthStore } from "./auth.store";
import type { AuthUser } from "./auth.types";

/**
 * Can this admin use `key` ("staff.view", "roles.manage", …)?
 * Super admin can do everything. Until GET /admin/auth/me has filled `access`
 * (e.g. a session saved before this was added) nothing is hidden; the API still answers 403.
 */
export const canAccess = (user: AuthUser | null, key: string) => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (!Array.isArray(user.access)) return true;
  return user.access.includes(key);
};

export function useAccess() {
  const user = useAuthStore((s) => s.user);
  return useCallback((key: string) => canAccess(user, key), [user]);
}
