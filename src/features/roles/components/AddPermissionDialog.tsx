"use client";

import { useEffect, useMemo, useState } from "react";
import { PermissionFormDto } from "../roles.types";

type Result = { success: boolean; message: string };

type PermissionFormDialogProps = {
  open: boolean;
  permissionId?: string;
  initialKey?: string;
  initialModuleName?: string;
  /** Existing module names so the user can reuse the exact same name (e.g. "Sale"). */
  existingModules?: string[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (dto: PermissionFormDto, id?: string) => Promise<Result>;
};

const ACTION_OPTIONS = [
  "view",
  "create",
  "edit",
  "delete",
  "approve",
  "publish",
  "export",
  "manage",
] as const;

const toModuleSlug = (moduleName: string) =>
  moduleName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

export function PermissionFormDialog({
  open,
  permissionId,
  initialKey = "",
  initialModuleName = "",
  existingModules = [],
  saving,
  onClose,
  onSubmit,
}: PermissionFormDialogProps) {
  const isEdit = Boolean(permissionId || initialKey);

  const [moduleName, setModuleName] = useState("");
  const [action, setAction] = useState<string>("view");
  const [key, setKey] = useState("");
  const [keyTouched, setKeyTouched] = useState(false);
  const [error, setError] = useState("");

  const uniqueModules = useMemo(
    () =>
      Array.from(
        new Set(existingModules.map((m) => m.trim()).filter(Boolean)),
      ),
    [existingModules],
  );

  useEffect(() => {
    if (!open) return;
    setModuleName(initialModuleName ?? "");
    setKey(initialKey ?? "");
    setKeyTouched(Boolean(initialKey));

    const parts = (initialKey ?? "").split(".");
    if (parts.length === 2 && ACTION_OPTIONS.includes(parts[1] as any)) {
      setAction(parts[1]);
    } else {
      setAction("view");
    }
    setError("");
  }, [open, permissionId, initialKey, initialModuleName]);

  // Jab moduleName ya action badle aur key manually edit na ki gayi ho to key auto-generate karein
  const handleModuleChange = (nextModule: string) => {
    setModuleName(nextModule);
    if (!keyTouched) {
      const slug = toModuleSlug(nextModule);
      setKey(slug ? `${slug}.${action}` : "");
    }
  };

  const handleActionChange = (nextAction: string) => {
    setAction(nextAction);
    if (!keyTouched) {
      const slug = toModuleSlug(moduleName);
      setKey(slug ? `${slug}.${nextAction}` : "");
    }
  };

  if (!open) return null;

  const handleSave = async () => {
    const trimmedModule = moduleName.trim();
    const trimmedKey = key.trim().toLowerCase();

    if (!trimmedModule) {
      setError("Module name is required (e.g. Sale).");
      return;
    }
    if (!trimmedKey) {
      setError("Permission key is required (e.g. sale.view).");
      return;
    }

    setError("");
    const res = await onSubmit(
      { key: trimmedKey, moduleName: trimmedModule },
      permissionId,
    );

    if (!res.success) {
      setError(res.message || "Failed to save permission.");
      return;
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border bg-white p-5 shadow-lg">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">
            {isEdit ? `Edit Permission: ${initialKey}` : "Add Permission"}
          </h2>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="cursor-pointer text-sm text-muted-foreground hover:text-foreground"
          >
            Close
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {/* Module Name (with existing module suggestions) */}
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Module Name
            </label>
            <input
              type="text"
              list="existing-permission-modules"
              value={moduleName}
              disabled={saving}
              onChange={(e) => handleModuleChange(e.target.value)}
              placeholder="e.g. Sale"
              className="h-10 w-full rounded-[10px] border px-3 text-sm outline-none focus:border-primary"
            />
            <datalist id="existing-permission-modules">
              {uniqueModules.map((mod) => (
                <option key={mod} value={mod} />
              ))}
            </datalist>

            {uniqueModules.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {uniqueModules.slice(0, 6).map((mod) => (
                  <button
                    key={mod}
                    type="button"
                    disabled={saving}
                    onClick={() => handleModuleChange(mod)}
                    className="cursor-pointer rounded-md border bg-muted/60 px-2 py-0.5 text-[11px] hover:bg-muted"
                  >
                    {mod}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Action helper */}
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Action (auto-builds key)
            </label>
            <select
              value={action}
              disabled={saving}
              onChange={(e) => handleActionChange(e.target.value)}
              className="h-10 w-full rounded-[10px] border bg-white px-3 text-sm outline-none focus:border-primary"
            >
              {ACTION_OPTIONS.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </div>

          {/* Permission Key */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-muted-foreground">
                Permission Key
              </label>
              {keyTouched && (
                <button
                  type="button"
                  onClick={() => {
                    setKeyTouched(false);
                    const slug = toModuleSlug(moduleName);
                    setKey(slug ? `${slug}.${action}` : "");
                  }}
                  className="cursor-pointer text-[11px] text-primary hover:underline"
                >
                  Auto-sync
                </button>
              )}
            </div>
            <input
              type="text"
              value={key}
              disabled={saving}
              onChange={(e) => {
                setKeyTouched(true);
                setKey(e.target.value);
              }}
              placeholder="e.g. sale.view"
              className="h-10 w-full rounded-[10px] border px-3 text-sm outline-none focus:border-primary"
            />
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="cursor-pointer rounded-[10px] border px-3 py-1.5 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="cursor-pointer rounded-[10px] bg-primary px-3 py-1.5 text-sm text-primary-foreground disabled:opacity-60"
          >
            {saving ? "Saving..." : isEdit ? "Update Permission" : "Add Permission"}
          </button>
        </div>
      </div>
    </div>
  );
}