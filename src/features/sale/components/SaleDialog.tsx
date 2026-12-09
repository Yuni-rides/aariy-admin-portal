"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { FieldError, FieldLabel } from "@/components/ui/Field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { ds, selectClass } from "@/features/products/components/ProductFormParts";
import { useSellersStore } from "@/features/sellers/sellers.store";
import { Seller } from "@/features/sellers/sellers.types";
import {
  CreateSaleDto,
  Sale,
  SaleAppliesTo,
} from "../sales.types";
import { Button } from "@/components/ui/Button";

type BrandOption = {
  id: string;
  name: string;
  sellerName?: string;
};

export type SaleFormState = {
  name: string;
  description: string;
  discountPercent: string;
  appliesTo: SaleAppliesTo;
  sellerId: string;
  brandIds: string[];
  startsAt: string;
  endsAt: string;
  market: string;
};

export const EMPTY_SALE_FORM: SaleFormState = {
  name: "",
  description: "",
  discountPercent: "",
  appliesTo: "SELECTED",
  sellerId: "",
  brandIds: [],
  startsAt: "",
  endsAt: "",
  market: "PK",
};

type SaleFormDialogProps = {
  open: boolean;
  /** Present when editing. */
  sale: Sale | null;
  saving: boolean;
  onClose: () => void;
  /** Return an error message to show it in the form, or null when saved. */
  onSave: (dto: CreateSaleDto, saleId?: string) => Promise<string | null>;
};

const toDateTimeLocal = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};

const toIsoString = (localValue: string) => {
  if (!localValue) return "";
  const d = new Date(localValue);
  return Number.isNaN(d.getTime()) ? localValue : d.toISOString();
};

const extractBrandsFromSellers = (sellers: Seller[]): BrandOption[] => {
  const map = new Map<string, BrandOption>();

  for (const seller of sellers) {
    const candidateList = [
      ...(seller.brands ?? []),
      ...(seller.brand ? [seller.brand] : []),
    ];

    for (const b of candidateList as Array<{ id?: string; name?: string }>) {
      if (b?.id && !map.has(b.id)) {
        map.set(b.id, {
          id: b.id,
          name: b.name || seller.name || b.id,
          sellerName: seller.name,
        });
      }
    }

    // Fallback if a seller itself acts as a brand with no nested brand object
    if (candidateList.length === 0 && seller.id) {
      if (!map.has(seller.id)) {
        map.set(seller.id, {
          id: seller.id,
          name: seller.name || seller.id,
          sellerName: seller.name,
        });
      }
    }
  }

  return Array.from(map.values());
};

export function SaleFormDialog({
  open,
  sale,
  saving,
  onClose,
  onSave,
}: SaleFormDialogProps) {
  const [form, setForm] = useState<SaleFormState>(EMPTY_SALE_FORM);
  const [brandSearch, setBrandSearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { sellers: storeSellers, fetchSellers } = useSellersStore();

  useEffect(() => {
    if (open) {
      fetchSellers({ status: "APPROVED", page: 1, limit: 100 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;

    setErrors({});
    setSubmitError(null);
    setBrandSearch("");
    setDropdownOpen(false);

    if (sale) {
      setForm({
        name: sale.name ?? "",
        description: sale.description ?? "",
        discountPercent: String(sale.discountPercent ?? ""),
        appliesTo: sale.appliesTo ?? "SELECTED",
        sellerId: sale.brandIds?.[0] ?? "",
        brandIds: sale.brandIds ?? [],
        startsAt: toDateTimeLocal(sale.startsAt),
        endsAt: toDateTimeLocal(sale.endsAt),
        market: sale.market ?? "PK",
      });
    } else {
      setForm(EMPTY_SALE_FORM);
    }
  }, [open, sale]);

  const approvedSellers = useMemo(
    () => (storeSellers ?? []).filter((s) => s.status === "APPROVED"),
    [storeSellers],
  );

  const allBrands = useMemo(
    () => extractBrandsFromSellers(approvedSellers),
    [approvedSellers],
  );

  const brandMap = useMemo(() => {
    const m = new Map<string, BrandOption>();
    for (const b of allBrands) m.set(b.id, b);
    return m;
  }, [allBrands]);

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    return allBrands.filter((b) => {
      const alreadySelected = form.brandIds.includes(b.id);
      if (alreadySelected) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        (b.sellerName?.toLowerCase().includes(q) ?? false) ||
        b.id.toLowerCase().includes(q)
      );
    });
  }, [allBrands, brandSearch, form.brandIds]);

  const update = <K extends keyof SaleFormState>(
    field: K,
    value: SaleFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const addBrand = (brandId: string) => {
    if (!brandId || form.brandIds.includes(brandId)) return;
    update("brandIds", [...form.brandIds, brandId]);
    setBrandSearch("");
    setDropdownOpen(false);
  };

  const removeBrand = (brandId: string) => {
    update(
      "brandIds",
      form.brandIds.filter((id) => id !== brandId),
    );
  };

  const handleSellerQuickSelect = (sellerId: string) => {
    update("sellerId", sellerId);
    const seller = approvedSellers.find((s) => s.id === sellerId);
    if (!seller) return;

    const sellerBrands = extractBrandsFromSellers([seller]);
    if (sellerBrands.length > 0) {
      const merged = Array.from(
        new Set([...form.brandIds, ...sellerBrands.map((b) => b.id)]),
      );
      update("brandIds", merged);
    }
  };

  const validate = (): Record<string, string> => {
    const nextErrors: Record<string, string> = {};
    const discount = Number(form.discountPercent);

    if (!form.name.trim()) {
      nextErrors.name = "Sale name is required";
    }
    if (
      !form.discountPercent.trim() ||
      Number.isNaN(discount) ||
      discount <= 0 ||
      discount > 100
    ) {
      nextErrors.discountPercent = "Enter a valid discount (1–100)";
    }
    if (form.appliesTo === "SELECTED" && form.brandIds.length === 0) {
      nextErrors.brandIds = "Select at least one brand";
    }
    if (!form.startsAt) {
      nextErrors.startsAt = "Start date & time is required";
    }
    if (!form.endsAt) {
      nextErrors.endsAt = "End date & time is required";
    } else if (
      form.startsAt &&
      new Date(form.endsAt).getTime() <= new Date(form.startsAt).getTime()
    ) {
      nextErrors.endsAt = "End time must be after start time";
    }

    return nextErrors;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const dto: CreateSaleDto = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      discountPercent: Number(form.discountPercent),
      appliesTo: form.appliesTo,
      brandIds: form.appliesTo === "SELECTED" ? form.brandIds : undefined,
      startsAt: toIsoString(form.startsAt),
      endsAt: toIsoString(form.endsAt),
      market: form.market.trim() || undefined,
    };

    const errMsg = await onSave(dto, sale?.id);
    if (errMsg) {
      setSubmitError(errMsg);
    }
  };

  return (
    <Modal open={open} onClose={onClose} className="h-auto max-w-[580px]">
      <form
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="sale-form-title"
        className="flex max-h-[90vh] flex-col gap-4 overflow-y-auto rounded-[14px] bg-white p-6 text-[#1F1A17]"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="sale-form-title" className="m-0 text-lg font-bold">
            {sale ? "Edit Sale" : "New Sale"}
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

        {submitError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {submitError}
          </div>
        )}

        {/* Sale Name & Discount */}
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          <div className="flex min-w-0 flex-col gap-1.5">
            <FieldLabel htmlFor="sale-name">Sale Name</FieldLabel>
            <input
              id="sale-name"
              className={ds.input}
              placeholder="e.g. Winter Sale"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              aria-invalid={!!errors.name}
            />
            <FieldError>{errors.name}</FieldError>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <FieldLabel htmlFor="sale-discount">Discount (%)</FieldLabel>
            <input
              id="sale-discount"
              type="number"
              min={1}
              max={100}
              className={ds.input}
              placeholder="20"
              value={form.discountPercent}
              onChange={(e) => update("discountPercent", e.target.value)}
              aria-invalid={!!errors.discountPercent}
            />
            <FieldError>{errors.discountPercent}</FieldError>
          </div>
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor="sale-description">Description</FieldLabel>
          <input
            id="sale-description"
            className={ds.input}
            placeholder="20% off festive wear"
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
          />
        </div>

        {/* Applies To & Market */}
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          <div className="flex min-w-0 flex-col gap-1.5">
            <FieldLabel htmlFor="sale-applies-to">Applies To</FieldLabel>
            <Select
              value={form.appliesTo}
              onValueChange={(val) => update("appliesTo", val as SaleAppliesTo)}
            >
              <SelectTrigger id="sale-applies-to" className={selectClass}>
                <SelectValue placeholder="Select scope" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SELECTED">Selected Brands</SelectItem>
                <SelectItem value="ALL">All Products</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <FieldLabel htmlFor="sale-market">Market</FieldLabel>
            <input
              id="sale-market"
              className={ds.input}
              placeholder="PK"
              value={form.market}
              onChange={(e) => update("market", e.target.value)}
            />
          </div>
        </div>

        {/* Searchable Multi-Select Brands */}
        {form.appliesTo === "SELECTED" && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FieldLabel htmlFor="sale-brand-search">
                Brands ({form.brandIds.length} selected)
              </FieldLabel>
              {form.brandIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => update("brandIds", [])}
                  className="cursor-pointer border-0 bg-transparent p-0 text-xs font-medium text-[#6B5E57] underline hover:text-[#1F1A17]"
                >
                  Clear all
                </button>
              )}
            </div>

            {/* Optional: filter/add brands from a specific approved seller */}
            {approvedSellers.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#6B5E57]">
                  Quick-add from approved seller (optional)
                </span>
                <Select
                  value={form.sellerId}
                  onValueChange={handleSellerQuickSelect}
                >
                  <SelectTrigger className={selectClass}>
                    <SelectValue placeholder="Choose a seller to add its brand" />
                  </SelectTrigger>
                  <SelectContent>
                    {approvedSellers.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Selected Brand Chips (Add / Remove) */}
            {form.brandIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5 rounded-lg border border-[#EADFD8] bg-[#FAF7F5] p-2">
                {form.brandIds.map((id) => {
                  const brand = brandMap.get(id);
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-3 py-1 text-xs font-medium text-white"
                    >
                      <span>{brand?.name ?? id}</span>
                      <button
                        type="button"
                        onClick={() => removeBrand(id)}
                        aria-label={`Remove ${brand?.name ?? id}`}
                        className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-white/80 hover:bg-white/20 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Search Input + Scrollable Results List */}
            <div className="relative">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5E57]" />
                <input
                  id="sale-brand-search"
                  type="text"
                  className={`${ds.input} pl-9`}
                  placeholder="Search brand by name..."
                  value={brandSearch}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setBrandSearch(e.target.value);
                    setDropdownOpen(true);
                  }}
                />
              </div>

              {dropdownOpen && (
                <div className="mt-1 max-h-44 overflow-y-auto rounded-lg border border-[#EADFD8] bg-white shadow-sm">
                  {filteredBrands.length === 0 ? (
                    <div className="flex items-center justify-between px-3 py-2.5 text-xs text-[#6B5E57]">
                      <span>No matching brands found</span>
                      <button
                        type="button"
                        onClick={() => setDropdownOpen(false)}
                        className="cursor-pointer border-0 bg-transparent font-medium text-[#1F1A17] underline"
                      >
                        Close
                      </button>
                    </div>
                  ) : (
                    filteredBrands.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => addBrand(b.id)}
                        className="flex w-full cursor-pointer items-center justify-between border-0 border-b border-[#F3ECE7] bg-transparent px-3 py-2 text-left text-sm last:border-b-0 hover:bg-[#FBEDE6]"
                      >
                        <span className="font-medium text-[#1F1A17]">
                          {b.name}
                        </span>
                        {b.sellerName && b.sellerName !== b.name && (
                          <span className="text-xs text-[#6B5E57]">
                            {b.sellerName}
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <FieldError>{errors.brandIds}</FieldError>
          </div>
        )}

        {/* Start & End Date */}
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          <div className="flex min-w-0 flex-col gap-1.5">
            <FieldLabel htmlFor="sale-starts-at">Starts At</FieldLabel>
            <input
              id="sale-starts-at"
              type="datetime-local"
              className={ds.input}
              value={form.startsAt}
              onChange={(e) => update("startsAt", e.target.value)}
              aria-invalid={!!errors.startsAt}
            />
            <FieldError>{errors.startsAt}</FieldError>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <FieldLabel htmlFor="sale-ends-at">Ends At</FieldLabel>
            <input
              id="sale-ends-at"
              type="datetime-local"
              className={ds.input}
              value={form.endsAt}
              onChange={(e) => update("endsAt", e.target.value)}
              aria-invalid={!!errors.endsAt}
            />
            <FieldError>{errors.endsAt}</FieldError>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 cursor-pointer rounded-lg border border-[#EADFD8] bg-white px-4 text-sm font-medium text-[#1F1A17] hover:bg-[#FAF7F5] disabled:opacity-50"
          >
            Cancel
          </button>
          <Button
            type="submit"
            disabled={saving}
            // className="h-10 cursor-pointer rounded-lg border-0 bg-[#1F1A17] px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Saving..." : sale ? "Update Sale" : "Create Sale"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}