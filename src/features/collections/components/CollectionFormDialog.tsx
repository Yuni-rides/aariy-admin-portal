"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, Loader2, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/Select";
import { cn } from "@/lib/utils";
import { mediaApi } from "@/shared/api/media.api";
import { AUTH_BYPASS } from "@/features/auth/auth.mock";
import { ds, selectClass } from "@/features/products/components/ProductFormParts";
import {
  DESCRIPTION_MAX,
  MARKETS,
  META_DESCRIPTION_MAX,
  META_TITLE_MAX,
  NAME_MAX,
  NAME_MIN,
  SLUG_PATTERN,
  SORT_ORDER_MAX,
  apiError,
  collectionSlug,
  mediaUrl,
} from "../collections.helpers";
import { Collection, Market, SaveCollectionDto } from "../collections.types";

type CollectionFormDialogProps = {
  open: boolean;
  /** Present when editing. */
  collection: Collection | null;
  saving: boolean;
  onClose: () => void;
  /** Return an error message to show it in the form, or null when saved. */
  onSave: (dto: SaveCollectionDto) => Promise<string | null>;
};

type Form = {
  market: Market;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  imageKey: string | null;
  isActive: boolean;
  sortOrder: string;
  metaTitle: string;
  metaDescription: string;
};

const fromCollection = (c: Collection | null): Form => ({
  market: c?.market ?? "PK",
  name: c?.name ?? "",
  slug: c?.slug ?? "",
  description: c?.description ?? "",
  image: c ? mediaUrl(c.imageKey, c.image) : null,
  imageKey: c?.imageKey ?? null,
  isActive: c?.isActive ?? true,
  sortOrder: String(c?.sortOrder ?? 0),
  metaTitle: c?.metaTitle ?? "",
  metaDescription: c?.metaDescription ?? "",
});

const validate = (f: Form): Record<string, string> => {
  const e: Record<string, string> = {};
  const name = f.name.trim();
  if (name.length < NAME_MIN || name.length > NAME_MAX) e.name = `Name must be ${NAME_MIN} to ${NAME_MAX} characters`;
  if (f.slug.trim() && !SLUG_PATTERN.test(f.slug.trim()))
    e.slug = "Use lowercase letters, numbers and single hyphens only";
  const sort = Number(f.sortOrder);
  if (!Number.isInteger(sort) || sort < 0 || sort > SORT_ORDER_MAX) e.sortOrder = `Use a whole number from 0 to ${SORT_ORDER_MAX}`;
  return e;
};

/** New / Edit collection popup. Market is chosen only when creating. */
export function CollectionFormDialog({ open, collection, saving, onClose, onSave }: CollectionFormDialogProps) {
  const isEdit = !!collection;
  const [form, setForm] = useState<Form>(fromCollection(collection));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setForm(fromCollection(collection));
    setErrors({});
    setFormError("");
  }, [open, collection]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
    setFormError("");
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    try {
      const item = await mediaApi.uploadFile(file, { purpose: "COLLECTION_IMAGE" });
      setForm((f) => ({ ...f, image: item.url, imageKey: item.key }));
    } catch (e) {
      if (AUTH_BYPASS) {
        // No backend locally: show a preview so the form can still be tried.
        setForm((f) => ({ ...f, image: URL.createObjectURL(file), imageKey: `local/${file.name}` }));
      } else {
        setFormError(apiError(e, "Image upload failed"));
      }
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(form);
    if (Object.values(found).some(Boolean)) {
      setErrors(found);
      return;
    }

    const next: SaveCollectionDto = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      description: form.description.trim(),
      imageKey: form.imageKey,
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder),
      metaTitle: form.metaTitle.trim(),
      metaDescription: form.metaDescription.trim(),
    };

    let dto: SaveCollectionDto;
    if (isEdit) {
      // PATCH: send only what changed. Renaming does not change the slug by itself.
      const before = fromCollection(collection);
      dto = {};
      if (next.name !== before.name) dto.name = next.name;
      if ((next.slug ?? before.slug) !== before.slug) dto.slug = next.slug;
      if (next.description !== before.description) dto.description = next.description;
      if (next.imageKey !== before.imageKey) dto.imageKey = next.imageKey;
      if (next.isActive !== before.isActive) dto.isActive = next.isActive;
      if (next.sortOrder !== Number(before.sortOrder)) dto.sortOrder = next.sortOrder;
      if (next.metaTitle !== before.metaTitle) dto.metaTitle = next.metaTitle;
      if (next.metaDescription !== before.metaDescription) dto.metaDescription = next.metaDescription;
      if (!Object.keys(dto).length) {
        onClose();
        return;
      }
    } else {
      dto = { ...next, market: form.market, imageKey: form.imageKey ?? undefined };
      (Object.keys(dto) as (keyof SaveCollectionDto)[]).forEach((k) => dto[k] === "" && delete dto[k]);
    }

    const error = await onSave(dto);
    if (error) setFormError(error);
  };

  return (
    <Modal open={open} onClose={onClose} className="h-auto max-w-[560px]">
      <form
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="collection-form-title"
        className="flex max-h-[90vh] flex-col gap-4 overflow-y-auto rounded-[14px] bg-white p-6 text-[#1F1A17]"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="collection-form-title" className="m-0 text-lg font-bold">
            {isEdit ? "Edit collection" : "New collection"}
          </h2>
          <button
            type="button"
            aria-label="Close"
            className="grid h-10 w-10 flex-none cursor-pointer place-items-center border-0 bg-transparent text-[#6B5E57]"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="col-market" className={ds.label}>
            Market
          </label>
          {isEdit ? (
            <div className={ds.readOnly}>
              {form.market}
              <span className="text-xs text-[#6B5E57]">Market cannot be changed</span>
            </div>
          ) : (
            <Select value={form.market} onValueChange={(v) => set("market", v as Market)}>
              <SelectTrigger id="col-market" className={selectClass}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MARKETS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="col-name" className={ds.label}>
            Name <span className={ds.req}>*</span>
          </label>
          <input
            id="col-name"
            className={ds.input}
            maxLength={NAME_MAX}
            placeholder="e.g. Winter Edit"
            value={form.name}
            aria-invalid={!!errors.name}
            onChange={(e) => set("name", e.target.value)}
          />
          {errors.name && <p className={ds.error}>{errors.name}</p>}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="col-slug" className={ds.label}>
            Slug <span className="text-xs font-normal text-[#6B5E57]">(optional, made from the name)</span>
          </label>
          <input
            id="col-slug"
            className={ds.input}
            placeholder={collectionSlug(form.name) || "winter-edit"}
            value={form.slug}
            aria-invalid={!!errors.slug}
            onChange={(e) => set("slug", e.target.value.toLowerCase())}
          />
          {errors.slug ? (
            <p className={ds.error}>{errors.slug}</p>
          ) : (
            isEdit && <p className={ds.hint}>Renaming does not change the slug. Change it here if needed.</p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="col-desc" className={ds.label}>
            Description
          </label>
          <textarea
            id="col-desc"
            className={ds.textarea}
            maxLength={DESCRIPTION_MAX}
            placeholder="Warm layers for the cold months"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className={ds.label}>Image</span>
          <div className="flex items-center gap-3">
            <div className="grid h-16 w-16 flex-none place-items-center overflow-hidden rounded-lg border border-[#EADFD8] bg-[#FBF8F6] text-[#A9461F]">
              {form.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`${process.env.NEXT_PUBLIC_MEDIA_BASE_URL}${form.imageKey}`}  alt="Collection image" className="h-full w-full object-cover" />
              ) : uploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <ImageIcon className="h-5 w-5" />
              )}
            </div>
            <button
              type="button"
              disabled={uploading}
              className={cn(ds.btn, ds.ghost, "h-10")}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? "Uploading..." : form.image ? "Change image" : "Upload image"}
            </button>
            {form.image && !uploading && (
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent text-sm font-semibold text-[#B3261E]"
                onClick={() => setForm((f) => ({ ...f, image: null, imageKey: null }))}
              >
                Remove
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadImage(file);
              e.target.value = "";
            }}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 cursor-pointer accent-[#A9461F]"
              checked={form.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
            />
            Active (shows on the storefront)
          </label>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="col-sort" className={ds.label}>
              Sort order
            </label>
            <input
              id="col-sort"
              type="number"
              inputMode="numeric"
              min={0}
              max={SORT_ORDER_MAX}
              className={ds.input}
              value={form.sortOrder}
              aria-invalid={!!errors.sortOrder}
              onChange={(e) => set("sortOrder", e.target.value)}
            />
            {errors.sortOrder && <p className={ds.error}>{errors.sortOrder}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="col-meta-title" className={ds.label}>
            SEO title
            <span className="ml-auto text-xs font-normal text-[#6B5E57]">
              {form.metaTitle.length}/{META_TITLE_MAX}
            </span>
          </label>
          <input
            id="col-meta-title"
            className={ds.input}
            maxLength={META_TITLE_MAX}
            placeholder="Optional"
            value={form.metaTitle}
            onChange={(e) => set("metaTitle", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="col-meta-desc" className={ds.label}>
            SEO description
            <span className="ml-auto text-xs font-normal text-[#6B5E57]">
              {form.metaDescription.length}/{META_DESCRIPTION_MAX}
            </span>
          </label>
          <textarea
            id="col-meta-desc"
            className={cn(ds.textarea, "min-h-20")}
            maxLength={META_DESCRIPTION_MAX}
            placeholder="Optional"
            value={form.metaDescription}
            onChange={(e) => set("metaDescription", e.target.value)}
          />
        </div>

        {formError && (
          <p role="alert" className="m-0 rounded-lg bg-[#FDE5E5] px-3 py-2 text-sm text-[#A12A2A]">
            {formError}
          </p>
        )}

        <div className="flex justify-end gap-2.5 border-t border-[#EADFD8] pt-4">
          <button type="button" className={cn(ds.btn, ds.ghost)} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving || uploading} className={cn(ds.btn, ds.primary)}>
            {saving ? "Saving..." : "Save collection"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
