"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Banknote, Lock, Pencil, Plus, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { toast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import { useAccess } from "@/features/auth/useAccess";
import { useRolesStore } from "../roles.store";
import { RoleFormDialog } from "./RoleFormDialog";
import {
  ACTIONS,
  MONEY_MODULES,
  SENSITIVE_MODULES,
  moduleState,
  permKey,
  samePermissions,
  setModuleAll,
  togglePermission,
} from "../roles.helpers";
import { PermissionFormDialog } from "./AddPermissionDialog";

type Result = { success: boolean; message: string };
type ConfirmAction = "delete" | "reset" | null;

export default function RolesPage() {
  const {
    roles,
    modules,
    loading,
    error,
    saving,
    fetchRoles,
    savePermissions,
    resetRole,
    createRole,
    updateRoleDetails,
    deleteRole,
    createPermission,
  updatePermission,
  } = useRolesStore();

  const can = useAccess();
  const canManage = can("roles.manage");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** Unsaved edits, per role id ("module.action" keys). */
  const [drafts, setDrafts] = useState<Record<string, string[]>>({});
  const [roleDialog, setRoleDialog] = useState<"new" | "edit" | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);


  type PermissionDialogState =
  | { mode: "new" }
  | { mode: "edit"; id: string; key: string; moduleName: string }
  | null;

const [permissionDialog, setPermissionDialog] =
  useState<PermissionDialogState>(null);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  useEffect(() => {
    if ((!selectedId || !roles.some((r) => r.id === selectedId)) && roles.length) setSelectedId(roles[0].id);
  }, [roles, selectedId]);

  const role = roles.find((r) => r.id === selectedId);
  const locked = !!role && !role.editable;
  const readOnly = locked || !canManage;
  const matrix: string[] = role ? drafts[role.id] ?? role.permissions : [];
  const draftChanged = !!role && !!drafts[role.id] && !samePermissions(role.permissions, drafts[role.id]);

  const changed = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(drafts).filter(([id, m]) => {
          const r = roles.find((x) => x.id === id);
          return r && r.editable && !samePermissions(r.permissions, m);
        }),
      ),
    [drafts, roles],
  );
  const changedCount = Object.keys(changed).length;

  // Warn before leaving the page with unsaved permission changes.
  useEffect(() => {
    if (!changedCount) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [changedCount]);

  const notify = <T extends Result>(res: T): T => {
    toast(
      res.success
        ? { title: res.message }
        : { variant: "destructive", title: "Action failed", description: res.message },
    );
    return res;
  };

  const edit = (next: string[]) => {
    if (!role || readOnly) return;
    setDrafts((d) => ({ ...d, [role.id]: next }));
  };

  const save = async () => {
    const res = notify(await savePermissions(changed));
    // Keep the drafts of roles that failed so nothing typed is lost.
    const failed = new Set(res.failedIds ?? []);
    setDrafts((d) => Object.fromEntries(Object.entries(d).filter(([id]) => failed.has(id))));
  };

  const dropDraft = (id: string) => setDrafts(({ [id]: _, ...rest }) => rest);

  const runConfirm = async () => {
    if (!role) return;
    if (confirmAction === "reset") {
      const res = notify(await resetRole(role.id));
      if (res.success) {
        setConfirmAction(null);
        dropDraft(role.id);
      }
      return;
    }
    const res = notify(await deleteRole(role.id));
    if (res.success) {
      setConfirmAction(null);
      dropDraft(role.id);
      setSelectedId(roles.find((r) => r.id !== role.id)?.id ?? null);
    }
  };

  const holders = role?.staffCount ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Roles &amp; Permissions</h1>
          <p className="text-[13px] text-muted-foreground">
            Super admin always has full access. Sidebar items and every API call follow these permissions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {changedCount > 0 && (
            <>
              <StatusBadge tone="warning">
                {changedCount} {changedCount === 1 ? "role" : "roles"} not saved
              </StatusBadge>
              <Button
                variant="ghost"
                disabled={saving}
                className="min-h-11 cursor-pointer rounded-[10px]"
                onClick={() => setDrafts({})}
              >
                Discard
              </Button>
            </>
          )}
          <Button
            disabled={!canManage || !changedCount || saving}
            title={canManage ? undefined : "Your role can't change permissions"}
            className="min-h-11 cursor-pointer rounded-[10px]"
            onClick={save}
          >
            {saving ? "Saving..." : "Save permissions"}
          </Button>
        </div>
      </div>

      {/* Role tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Roles">
        {roles.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={r.id === selectedId}
            onClick={() => setSelectedId(r.id)}
            className={cn(
              "relative min-h-11 cursor-pointer rounded-[10px] border px-3.5 text-sm font-medium",
              r.id === selectedId
                ? "border-foreground bg-foreground text-white"
                : "border-input bg-white hover:bg-muted",
            )}
          >
            {r.name}
            {changed[r.id] && (
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#E0A11B]" aria-label="Unsaved changes" />
            )}
          </button>
        ))}
        {canManage && (
        <button
          type="button"
          aria-label="New role"
          title="New role"
          onClick={() => setRoleDialog("new")}
          className="grid min-h-11 w-11 cursor-pointer place-items-center rounded-[10px] border border-dashed border-input bg-white hover:bg-muted"
        >
          <Plus className="h-4 w-4" />
        </button>
        )}
      </div>

      {error && !roles.length ? (
        <Card className="flex flex-col items-center gap-3 rounded-2xl p-8 text-center text-sm shadow-none">
          <p className="text-destructive">{error}</p>
          <Button variant="secondary" className="min-h-11 cursor-pointer rounded-[10px]" onClick={() => fetchRoles(true)}>
            Try again
          </Button>
        </Card>
      ) : loading || !role ? (
        <Card className="rounded-2xl p-8 text-center text-sm text-muted-foreground shadow-none">Loading...</Card>
      ) : (
        <Card className="flex flex-col gap-4 rounded-2xl p-[18px] shadow-none">
          {/* Role details */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[15px] font-semibold">{role.name}</h2>
                {role.isSystem && <StatusBadge tone="neutral">Built-in</StatusBadge>}
                {locked && (
                  <StatusBadge tone="neutral">
                    <Lock className="mr-1 inline h-3 w-3" /> Locked
                  </StatusBadge>
                )}
              </div>
              {role.description && <p className="text-[13px] text-muted-foreground">{role.description}</p>}
              <p className="mt-1 text-[13px] text-muted-foreground">
                {draftChanged ? `${matrix.length} permissions (not saved)` : `${role.permissionCount} permissions`}
                {role.summary ? ` · ${role.summary}` : ""} ·{" "}
                <Link href="/staff" className="text-primary hover:underline">
                  {holders} {holders === 1 ? "staff member" : "staff members"}
                </Link>
              </p>
            </div>
            <div className="flex gap-2">
              {canManage && role.isSystem && role.editable && (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={saving}
                  className="cursor-pointer rounded-[10px]"
                  onClick={() => setConfirmAction("reset")}
                >
                  <RotateCcw /> Reset to default
                </Button>
              )}
              {canManage && !role.isSystem && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="cursor-pointer rounded-[10px]"
                    onClick={() => setRoleDialog("edit")}
                  >
                    <Pencil /> Rename
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="cursor-pointer rounded-[10px] text-destructive"
                    onClick={() => setConfirmAction("delete")}
                  >
                    <Trash2 /> Delete
                  </Button>
                </>
              )}
            </div>
          </div>

          {locked && (
            <p className="rounded-[10px] bg-muted px-3 py-2 text-[13px] text-muted-foreground">
              {role.key === "SUPER_ADMIN" ? "Super admin" : role.name} always has every permission. It can&apos;t be
              changed.
            </p>
          )}
          {!locked && !canManage && (
            <p className="rounded-[10px] bg-muted px-3 py-2 text-[13px] text-muted-foreground">
              You can view these permissions. Changing them needs the Roles: Manage permission.
            </p>
          )}
{role.key === "SUPER_ADMIN" ?
            <Button
            
                      className="min-h-11 w-3xs cursor-pointer rounded-[10px] bg-black"

          type="button"
     
          aria-label="New permssion"
onClick={() => setPermissionDialog({ mode: "new" })}          title=""
        >
          <Plus className="h-4 w-4" /> Add Permission
        </Button>:<span></span>
}

          {/* Matrix */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] table-fixed text-sm">
              <colgroup>
                <col className="w-[220px]" />
                {ACTIONS.map((a) => (
                  <col key={a.key} />
                ))}
              </colgroup>
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="px-2 py-2 font-medium">Module</th>
                  {ACTIONS.map((a) => (
                    <th key={a.key} className="px-2 py-2 text-center font-medium">{a.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {modules.map((mod) => {
                  const state = moduleState(matrix, mod);
                  return (
                    <tr key={mod.key} className="border-t">
                      <td className="px-2 py-2.5">
                        <label className={cn("flex items-center gap-2.5", !readOnly && "cursor-pointer")}>
                          <Checkbox
                            checked={state === "all" ? true : state === "some" ? "indeterminate" : false}
                            disabled={readOnly || saving}
                            onCheckedChange={() => edit(setModuleAll(matrix, mod, state !== "all"))}
                            aria-label={`All ${mod.name} permissions`}
                            className="h-4 w-4 rounded"
                          />
                          <span className="font-medium">{mod.name}</span>
                          {SENSITIVE_MODULES.has(mod.key) && (
                            <span title="Sensitive: controls who can do what, or shows personal data">
                              <ShieldAlert className="h-3.5 w-3.5 text-[#8A5A00]" />
                            </span>
                          )}
                          {MONEY_MODULES.has(mod.key) && (
                            <span title="Moves money. Keep this to the Finance role.">
                              <Banknote className="h-3.5 w-3.5 text-[#1F7A4D]" />
                            </span>
                          )}
                        </label>
                      </td>
                      {ACTIONS.map((a) => {
                        const hint = mod.actions[a.key];
                        return (
                          <td key={a.key} className="px-2 py-2.5">
                            <div className="flex items-center justify-center">
                              {hint !== undefined ? (
                                <Checkbox
                                  checked={matrix.includes(permKey(mod.key, a.key))}
                                  disabled={readOnly || saving}
                                  onCheckedChange={() => edit(togglePermission(matrix, mod, a.key))}
                                  aria-label={`${mod.name}: ${a.label}`}
                                  title={hint}
                                  className="h-5 w-5 rounded"
                                />
                              ) : (
                                <span className="text-muted-foreground/50" aria-label="Not applicable">—</span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="text-[13px] text-muted-foreground">
            Ticking any action also gives View. Hover a box to see what it allows. Changes apply to staff on their next
            request and are written to the audit log.
          </p>
        </Card>
      )}

      <RoleFormDialog
        open={roleDialog !== null}
        role={roleDialog === "edit" ? role : undefined}
        roles={roles}
        saving={saving}
        onClose={() => setRoleDialog(null)}
        onSubmit={async (dto) => {
          if (roleDialog === "edit" && role) return notify(await updateRoleDetails(role.id, dto));
          const res = notify(await createRole(dto));
          if (res.success && res.id) setSelectedId(res.id);
          return res;
        }}
      />

      <ConfirmDialog
        open={confirmAction !== null}
        destructive={confirmAction === "delete"}
        loading={saving}
        title={
          confirmAction === "reset"
            ? `Reset ${role?.name ?? ""} to its default permissions?`
            : `Delete the ${role?.name ?? ""} role?`
        }
        description={
          confirmAction === "reset"
            ? `Every change made to this role is replaced with the built-in defaults${
                holders ? `. ${holders} staff with this role are affected on their next request` : ""
              }.${role && changed[role.id] ? " Your unsaved edits to it are discarded too." : ""}`
            : holders
              ? `${holders} staff ${holders === 1 ? "member has" : "members have"} this role. Give them another role on the Staff page first.`
              : "This can't be undone."
        }
        confirmLabel={confirmAction === "reset" ? "Reset role" : "Delete role"}
        onClose={() => setConfirmAction(null)}
        onConfirm={runConfirm}
      />

<PermissionFormDialog
  open={permissionDialog !== null}
  permissionId={
    permissionDialog?.mode === "edit" ? permissionDialog.id : undefined
  }
  initialKey={permissionDialog?.mode === "edit" ? permissionDialog.key : ""}
  initialModuleName={
    permissionDialog?.mode === "edit" ? permissionDialog.moduleName : ""
  }
  saving={saving}
  onClose={() => setPermissionDialog(null)}
  onSubmit={async (dto, permId) => {
    return permId
      ? notify(await updatePermission(permId, dto))
      : notify(await createPermission(dto));
  }}
/>
    </div>
  );
}