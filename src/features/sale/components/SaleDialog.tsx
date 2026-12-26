"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { ds } from "@/features/products/components/ProductFormParts";
import { resolveMediaSrc } from "@/features/settings/settings.helpers";
import { apiErrorMessage } from "@/shared/helpers/apiError";
import { mediaApi } from "@/shared/api/media.api";
import { SalesApi, salePickers } from "../sales.api";
import { formatDateTime, MAX_DISCOUNT, MIN_DISCOUNT, toDateTimeLocal } from "../sales.helper";
import { CreateSaleDto, PickItem, SaleAppliesTo, SaleDetail } from "../sales.types";
import { SalePicker } from "./SalePicker";

const DEFAULT_MARKET = "PK";

type SaleForm = {
  name: string;
  description: string;
  discountPercent: string;
  appliesTo: SaleAppliesTo;
  brands: PickItem[];
  categories: PickItem[];
  products: PickItem[];
  startsAt: string;
  endsAt: string;
  imageKey: string | null;
  image: string | null;
};

type Errors = Partial<Record<"name" | "discountPercent" | "picked" | "startsAt" | "endsAt", string>>;

const EMPTY: SaleForm = {
  name: "",
  description: "",
  discountPercent: "",
  appliesTo: "SELECTED",
  brands: [],
  categories: [],
  products: [],
  startsAt: "",
  endsAt: "",
  imageKey: null,
  image: null,
};

const toForm = (s: SaleDetail): SaleForm => ({
  name: s.name,
  description: s.description ?? "",
  discountPercent: String(s.discountPercent),
  appliesTo: s.appliesTo,
  brands: s.brands,
  categories: s.categories,
  products: s.products.map((p) => ({ id: p.id, name: p.name, note: p.brand?.name, image: p.image })),
  startsAt: toDateTimeLocal(s.startsAt),
  endsAt: toDateTimeLocal(s.endsAt),
  imageKey: s.imageKey,
  image: s.image,
});

const idsOf = (items: PickItem[]) => items.map((i) => i.id);

function validate(form: SaleForm): Errors {
  const errors: Errors = {};
  const discount = Number(form.discountPercent);
  if (form.name.trim().length < 2) errors.name = "Enter a name";
  if (!Number.isInteger(discount) || discount < MIN_DISCOUNT || discount > MAX_DISCOUNT)
    errors.discountPercent = `Enter a whole number from ${MIN_DISCOUNT} to ${MAX_DISCOUNT}`;
  if (form.appliesTo === "SELECTED" && !form.brands.length && !form.categories.length && !form.products.length)
    errors.picked = "Choose at least one brand, category or product";
  if (!form.startsAt) errors.startsAt = "Choose when it starts";
  if (!form.endsAt) errors.endsAt = "Choose when it ends";
  else if (form.startsAt && new Date(form.endsAt) <= new Date(form.startsAt))
    errors.endsAt = "It must end after it starts";
  return errors;
}

const toDto = (form: SaleForm): CreateSaleDto => ({
  name: form.name.trim(),
  description: form.description.trim() || null,
  discountPercent: Number(form.discountPercent),
  appliesTo: form.appliesTo,
  ...(form.appliesTo === "SELECTED"
    ? {
        brandIds: idsOf(form.brands),
        categoryIds: idsOf(form.categories),
        productIds: idsOf(form.products),
      }
    : {}),
  startsAt: new Date(form.startsAt).toISOString(),
  endsAt: new Date(form.endsAt).toISOString(),
});

type SaleFormDialogProps = {
  open: boolean;
  /** Set when editing. */
  saleId: string | null;
  saving: boolean;
  onClose: () => void;
  /** Returns an error message to show in the form, or null when saved. */
  onSave: (dto: CreateSaleDto, saleId: string | null) => Promise<string | null>;
};

export function SaleFormDialog({ open, saleId, ...rest }: SaleFormDialogProps) {
  return (
    <Modal open={open} onClose={rest.onClose} className="h-auto max-h-none max-w-[600px]">
      {open && <SaleFormBody key={saleId ?? "new"} saleId={saleId} {...rest} />}
    </Modal>
  );
}

function SaleFormBody({ saleId, saving, onClose, onSave }: Omit<SaleFormDialogProps, "open">) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<SaleForm>(EMPTY);
  const [original, setOriginal] = useState<SaleForm | null>(null);
  const [vendors, setVendors] = useState<SaleDetail["vendors"]>([]);
  const [loading, setLoading] = useState(!!saleId);
  const [loadFailed, setLoadFailed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!saleId) return;
    let current = true;
    SalesApi.getSale(saleId)
      .then((res) => {
        if (!current) return;
        if (!res.data) throw new Error(res.message);
        setForm(toForm(res.data));
        setOriginal(toForm(res.data));
        setVendors(res.data.vendors);
      })
      .catch((err) => {
        if (!current) return;
        setLoadFailed(true);
        setFormError(apiErrorMessage(err, "Could not load this sale"));
      })
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [saleId]);

  const update = (patch: Partial<SaleForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors({});
  };

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const saved = await mediaApi.uploadFile(file, { purpose: "BANNER_IMAGE" });
      update({ imageKey: saved.key, image: saved.key });
    } catch (err) {
      setFormError(apiErrorMessage(err, "Could not upload the image"));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;
    const dto = {
      ...toDto(form),
      ...(saleId ? {} : { market: DEFAULT_MARKET }),
      // Only a new or removed image is sent; the saved one stays as it is.
      ...(form.imageKey !== (original?.imageKey ?? null) ? { imageKey: form.imageKey } : {}),
    };
    setFormError(await onSave(dto, saleId));
  };

  const preview = resolveMediaSrc(form.image);

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex max-h-[90vh] flex-col gap-4 overflow-y-auto rounded-[14px] bg-white p-6 text-[#1F1A17]"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="m-0 text-lg font-bold">{saleId ? "Edit sale" : "New sale"}</h2>
        <button
          type="button"
          aria-label="Close"
          className="grid h-10 w-10 flex-none cursor-pointer place-items-center border-0 bg-transparent text-[#6B5E57]"
          onClick={onClose}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {formError && (
        <p role="alert" className="m-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-[#6B5E57]">Loading…</p>
      ) : loadFailed ? null : (
        <>
          <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="sale-name" className={ds.label}>Name</label>
              <input
                id="sale-name"
                className={ds.input}
                placeholder="Winter Sale"
                maxLength={120}
                value={form.name}
                aria-invalid={!!errors.name}
                onChange={(e) => update({ name: e.target.value })}
              />
              {errors.name && <p className={ds.error}>{errors.name}</p>}
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="sale-discount" className={ds.label}>Discount (%)</label>
              <input
                id="sale-discount"
                inputMode="numeric"
                className={ds.input}
                placeholder="20"
                value={form.discountPercent}
                aria-invalid={!!errors.discountPercent}
                onChange={(e) => update({ discountPercent: e.target.value })}
              />
              {errors.discountPercent && <p className={ds.error}>{errors.discountPercent}</p>}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sale-description" className={ds.label}>
              Description <span className={ds.hint}>Optional</span>
            </label>
            <textarea
              id="sale-description"
              className={cn(ds.textarea, "min-h-20")}
              maxLength={2000}
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="sale-starts" className={ds.label}>Starts</label>
              <input
                id="sale-starts"
                type="datetime-local"
                className={ds.input}
                value={form.startsAt}
                aria-invalid={!!errors.startsAt}
                onChange={(e) => update({ startsAt: e.target.value })}
              />
              {errors.startsAt && <p className={ds.error}>{errors.startsAt}</p>}
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="sale-ends" className={ds.label}>Ends</label>
              <input
                id="sale-ends"
                type="datetime-local"
                className={ds.input}
                value={form.endsAt}
                aria-invalid={!!errors.endsAt}
                onChange={(e) => update({ endsAt: e.target.value })}
              />
              {errors.endsAt && <p className={ds.error}>{errors.endsAt}</p>}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className={ds.label}>Image <span className={ds.hint}>Optional. Shown on the storefront sale page.</span></span>
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="h-32 w-full rounded-lg object-cover" />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                className={cn(ds.btn, ds.ghost)}
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                <ImagePlus className="h-4 w-4" />
                {uploading ? "Uploading…" : form.imageKey ? "Change image" : "Upload image"}
              </button>
              {form.imageKey && !uploading && (
                <button
                  type="button"
                  className={cn(ds.btn, ds.ghost)}
                  onClick={() => update({ imageKey: null, image: null })}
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
              aria-label="Sale image"
              onChange={(e) => upload(e.target.files?.[0])}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className={ds.label}>What is on sale</span>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="What is on sale">
              {(["SELECTED", "ALL"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={form.appliesTo === v}
                  onClick={() => update({ appliesTo: v })}
                  className={cn(ds.btn, form.appliesTo === v ? ds.primary : ds.ghost)}
                >
                  {v === "ALL" ? "Everything" : "Only what I choose"}
                </button>
              ))}
            </div>
          </div>

          {form.appliesTo === "SELECTED" && (
            <>
              <SalePicker
                label="Brands"
                placeholder="Search by vendor or brand"
                selected={form.brands}
                search={salePickers.brands}
                onChange={(brands) => update({ brands })}
              />
              <SalePicker
                label="Categories (with their sub-categories)"
                placeholder="Search categories"
                selected={form.categories}
                search={salePickers.categories}
                onChange={(categories) => update({ categories })}
              />
              <SalePicker
                label="Products"
                placeholder="Search products"
                selected={form.products}
                search={salePickers.products}
                onChange={(products) => update({ products })}
              />
              {errors.picked && <p role="alert" className={ds.error}>{errors.picked}</p>}
            </>
          )}

          {saleId && (
            <div className="flex flex-col gap-1.5">
              <span className={ds.label}>Vendors who joined ({vendors.length})</span>
              {vendors.length === 0 ? (
                <p className="m-0 text-[13px] text-[#6B5E57]">No vendor has applied yet, so nothing is on sale.</p>
              ) : (
                <ul className="m-0 max-h-40 list-none overflow-y-auto rounded-lg border border-[#EADFD8] p-0">
                  {vendors.map((v) => (
                    <li
                      key={v.id}
                      className="flex justify-between gap-3 border-b border-[#F3ECE7] px-3 py-2 text-sm last:border-b-0"
                    >
                      <span className="truncate font-medium">{v.name}</span>
                      <span className="whitespace-nowrap text-[#6B5E57]">{formatDateTime(v.joinedAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="mt-2 flex justify-end gap-2.5">
            <button type="button" className={cn(ds.btn, ds.ghost)} disabled={saving} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={cn(ds.btn, ds.primary)} disabled={saving || uploading}>
              {saving ? "Saving…" : "Save sale"}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
