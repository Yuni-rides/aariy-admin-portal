"use client";

import { useEffect, useState } from "react";

type Result = { success: boolean; message: string };

export type PermissionFormDto = {
  key: string;
  moduleName: string;
};

type PermissionFormDialogProps = {
  open: boolean;
  permissionId?: string;
  initialKey?: string;
  initialModuleName?: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (dto: PermissionFormDto, id?: string) => Promise<Result>;
};

export function PermissionFormDialog({
  open,
  permissionId,
  initialKey = "",
  initialModuleName = "",
  saving,
  onClose,
  onSubmit,
}: PermissionFormDialogProps) {
  const isEdit = Boolean(permissionId);

  const [moduleName, setModuleName] = useState("");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setModuleName(initialModuleName ?? "");
    setKey(initialKey ?? "");
    setError("");
  }, [open, permissionId, initialKey, initialModuleName]);

  if (!open) return null;

  const handleSave = async () => {
    const trimmedModule = moduleName.trim();
    const trimmedKey = key.trim();

    if (!trimmedModule) {
      setError("Name is required.");
      return;
    }
    if (!isEdit && !trimmedKey) {
      setError("Permission key is required.");
      return;
    }

    setError("");
    const res = await onSubmit(
      { key: trimmedKey, moduleName: trimmedModule },
      permissionId,
    );

    if (!res.success) {
      setError(res.message || "Failed to save.");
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
            {isEdit ? "Edit Name" : "Add Permission"}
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
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Name
            </label>
            <input
              type="text"
              autoFocus
              value={moduleName}
              disabled={saving}
              onChange={(e) => setModuleName(e.target.value)}
              placeholder="e.g. Sale"
              className="h-10 w-full rounded-[10px] border px-3 text-sm outline-none focus:border-primary"
            />
          </div>

          {!isEdit && (
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Key
              </label>
              <input
                type="text"
                value={key}
                disabled={saving}
                onChange={(e) => setKey(e.target.value)}
                placeholder="e.g. sale.view"
                className="h-10 w-full rounded-[10px] border px-3 text-sm outline-none focus:border-primary"
              />
            </div>
          )}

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
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}