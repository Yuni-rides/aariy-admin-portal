"use client";

/**
 * Add / edit / review a product.
 *
 * - No productId        → "Add product" (create)
 * - productId           → "Edit product" (update)
 * - productId + "view"  → read-only review with Approve / Reject
 *
 * Logic (validation, building the API body) lives in productForm.helpers.ts.
 * This file is: load data → keep form state → render the screen.
 */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Trash2, X } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ReasonDialog } from "@/components/ui/ReasonDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/Select";
import { toast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import { mediaApi } from "@/shared/api/media.api";
import { AUTH_BYPASS } from "@/features/auth/auth.mock";
import { useSellersStore } from "@/features/sellers/sellers.store";
import type { Seller } from "@/features/sellers/sellers.types";
import { useCategoriesStore } from "@/features/categories/categories.store";
import { categoryApi } from "@/features/categories/categories.api";
import type { CategoryField } from "@/features/categories/categories.types";
import { findCategoryRecursive } from "@/features/categories/categories.helpers";
import { useSizeChartsStore } from "@/features/sizeCharts/sizeCharts.store";
import { SizeChartDialog } from "@/features/sizeCharts/components/SizeChartDialog";
import { useProductsStore } from "../products.store";
import {
  productStatusLabelMap,
  productStatusToneMap,
  MAX_DISPATCH_DAYS,
  MAX_VARIANTS,
  META_DESCRIPTION_MAX,
  META_TITLE_MAX,
  defaultMetaDescription,
  defaultMetaTitle,
  newVariantId,
  productSlug,
} from "../products.helpers";
import { SeoPreview } from "./SeoPreview";
import { ProductAttributesCard } from "./ProductAttributesCard";
import { FormImage, ProductPhotosCard } from "./ProductPhotosCard";
import { FieldError, FieldHint, FieldLabel, FormCard, cellSelectClass, ds, selectClass } from "./ProductFormParts";
import { ProductCategoryField } from "./categoryPick";
import {
  EMPTY_FORM,
  EMPTY_SIZE_CHART,
  FieldGroups,
  FormState,
  FormVariant,
  
  buildCreateProductDto,
  
  buildUpdateProductDto,
  emptyVariant,
  getChecklist,
  toFormImages,
  toNumber,
  validateForm,
} from "../Product.logic";
import { ProductCollectionsCard } from "./productFormCollectionSection";

type ProductFormPageProps = {
  /** Present when editing or viewing an existing product. */
  productId?: string;
  /** "view" shows the same screen read-only, with Approve / Reject instead of Save. */
  mode?: "edit" | "view";
};

/** A seller has one brand; older records keep it in a `brands` list. */
const brandOf = (s?: Seller) => s?.brand ?? s?.brands?.[0] ?? null;

export default function ProductFormPage({ productId, mode = "edit" }: ProductFormPageProps) {
  // ═══════════════════════════════════════════════════════════
  // 1. Mode
  // ═══════════════════════════════════════════════════════════
  const router = useRouter();
  const isEdit = !!productId;
  const readOnly = mode === "view" && isEdit;

  // ═══════════════════════════════════════════════════════════
  // 2. Stores (data shared with other screens)
  // ═══════════════════════════════════════════════════════════
  const { product, saving, getProductById, createProduct, updateProduct, approveProduct, rejectProduct } =
    useProductsStore();
  const { sellers: storeSellers, fetchSellers } = useSellersStore();
  const { categories, fetchCategories } = useCategoriesStore();
  const { charts, fetchCharts, createChart, saving: savingChart } = useSizeChartsStore();



  /**
   * The store keeps the last product opened. Only trust it when it is the one in the URL,
   * otherwise "Add product" would show leftovers from the last edit.
   */
  const currentProduct = isEdit && product?.id === productId ? product : null;

  // ═══════════════════════════════════════════════════════════
  // 3. Local state (only this screen needs it)
  // ═══════════════════════════════════════════════════════════
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fields, setFields] = useState<CategoryField[]>([]);
  const [loadingFields, setLoadingFields] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [chartDialogOpen, setChartDialogOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  // ═══════════════════════════════════════════════════════════
  // 4. Load data
  // ═══════════════════════════════════════════════════════════

  // 4a. Sellers and categories, once.
  useEffect(() => {
    fetchSellers({ status: "APPROVED", page: 1, limit: 100 });
    fetchCategories();
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);



  // 4b. The product being edited.
  useEffect(() => {
    if (productId) getProductById(productId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  // 4c. When the product arrives, copy it into the form.
  useEffect(() => {
    if (!currentProduct) return;
    const p = currentProduct;
    const variants: FormVariant[] = (p.variants ?? []).map((v) => ({
      id: v.id || newVariantId(),
      options: v.options ?? {},
      size: v.size ?? "",
      colour: v.color ?? "",
      sku: v.sku ?? "",
      barcode: v.barcode ?? "",
      price: v.priceMinor ? String(v.priceMinor) : "",
      compareAtPrice: v.compareAtMinor ? String(v.compareAtMinor) : "",
      stock: v.stockOnHand != null ? String(v.stockOnHand) : "",
    }));

    setForm({
      sellerId: p.sellerId,
      name: p.name,
      categoryId: p.category?.id ?? "",
      description: p.description ?? "",
      material: p.material ?? "",
      care: p.care ?? "",
      dispatchMin: p.dispatchMinDays?.toString() ?? "",
      dispatchMax: p.dispatchMaxDays?.toString() ?? "",
      attributes: p.attributes ?? {},
      variants: variants.length ? variants : [emptyVariant()],
      images: toFormImages(p.images),
      sizeChartId: p.sizeChart?.id ?? "",
      productSizeChart: p.sizeChart ?? EMPTY_SIZE_CHART,
      metaTitle: p.metaTitle ?? "",
      metaDescription: p.metaDescription ?? "",
      collectionIds:
        (p as any).collectionIds ??
        (p as any).collections?.map((c: { id: string }) => c.id) ??
        [],   // ← yeh teen lines nayi
    });
    setDirty(false);
  }, [currentProduct]);

  // ═══════════════════════════════════════════════════════════
  // 5. Seller, brand and size charts
  // ═══════════════════════════════════════════════════════════
  const sellers = useMemo(() => (storeSellers ?? []).filter((s) => s.status === "APPROVED"), [storeSellers]);
  const seller = sellers.find((s) => s.id === form.sellerId);
  const sellerName = seller?.name ?? currentProduct?.sellerName ?? "";

  const brand = brandOf(seller);
  // In edit mode the seller may not be in the first 100, so fall back to the product's own brand.
  // TODO: check which field the product API uses for the brand and keep only that one.
  const brandId: string | null =
    brand?.id ?? (currentProduct as any)?.brandId ?? (currentProduct as any)?.brand?.id ?? null;
  const brandName: string = brand?.name ?? (currentProduct as any)?.brand?.name ?? sellerName;

  // 5a. Load the brand's charts whenever the brand changes.
  useEffect(() => {
    if (brandId) fetchCharts(brandId);
  }, [brandId, fetchCharts]);

  // fetchCharts(brandId) already returns only this brand's charts, so no extra filtering here.
  // The product's saved chart is added in case the list doesn't include it.
  const brandCharts = useMemo(() => {
    const list = [...charts];
    const own = form.productSizeChart;
    if (own?.id && !list.some((c) => c.id === own.id)) list.push(own as (typeof charts)[number]);
    return list;
  }, [charts, form.productSizeChart]);

  const chosenChart = brandCharts.find((c) => c.id === form.sizeChartId);

  // ═══════════════════════════════════════════════════════════
  // 6. Category fields (they decide the attributes card and the variant columns)
  // ═══════════════════════════════════════════════════════════
  const category = form.categoryId ? findCategoryRecursive(categories, form.categoryId) : undefined;

  useEffect(() => {
    if (!form.categoryId) {
      setFields([]);
      return;
    }
    let active = true; // ignore the answer if the category changed before it came back
    setLoadingFields(true);
    categoryApi
      .getCategoryFields(form.categoryId)
      .catch(() => findCategoryRecursive(categories, form.categoryId)?.fields ?? [])
      .then((list) => {
        if (!active) return;
        setFields(list.filter((f) => f.isActive !== false).sort((a, b) => a.sortOrder - b.sortOrder));
        setLoadingFields(false);
      });
    return () => {
      active = false;
    };
  }, [form.categoryId, categories]);

  const groups: FieldGroups = useMemo(
    () => ({
      detailFields: fields.filter((f) => !f.isVariant),
      variantFields: fields.filter((f) => f.isVariant),
    }),
    [fields],
  );
  const { detailFields, variantFields } = groups;
  // If the category already has a colour column, hide our own Colour column.
  const hasColourField = variantFields.some((f) => /colou?r/i.test(f.code) || /colou?r/i.test(f.name));

  // ═══════════════════════════════════════════════════════════
  // 7. Changing the form
  // ═══════════════════════════════════════════════════════════
  const clearError = (key: string) => setErrors(({ [key]: _, ...rest }) => rest);

  /** Change one field, mark the form as unsaved, clear that field's error. */
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setDirty(true);
    setForm((f) => ({ ...f, [key]: value }));
    clearError(key as string);
  };

  /** Charts belong to a brand, so a new seller means choosing a chart again. */
  const changeSeller = (sellerId: string) => {
    setDirty(true);
    setForm((f) => ({ ...f, sellerId, sizeChartId: "", productSizeChart: EMPTY_SIZE_CHART }));
    clearError("sellerId");
  };

  /** Attributes and variant options belong to the category, so start them fresh. */
  const changeCategory = (categoryId: string) => {
    setDirty(true);
    setForm((f) => ({
      ...f,
      categoryId,
      attributes: {},
      variants: f.variants.map((v) => ({ ...v, options: {} })),
    }));
    clearError("categoryId");
  };

  const updateVariant = (id: string, changes: Partial<FormVariant>) => {
    setDirty(true);
    setForm((f) => ({ ...f, variants: f.variants.map((v) => (v.id === id ? { ...v, ...changes } : v)) }));
  };

  const setVariantOption = (v: FormVariant, field: CategoryField, value: string) => {
    const options = { ...v.options, [field.code]: value };
    // The first variant field is treated as the size for lists and search.
    const isFirst = variantFields[0]?.code === field.code;
    updateVariant(v.id, { options, ...(isFirst ? { size: value } : {}) });
  };

  // ═══════════════════════════════════════════════════════════
  // 8. Photos
  // ═══════════════════════════════════════════════════════════
  const addImages = async (files: File[]) => {
    setUploading(true);
    try {
      // The media API takes 5 files at a time; upload in groups and keep the order.
      const uploaded: FormImage[] = [];
      for (let i = 0; i < files.length; i += 5) {
        const batch = await mediaApi.uploadFiles(files.slice(i, i + 5), { purpose: "PRODUCT_IMAGE" });
        uploaded.push(...batch.map((m) => ({ url: m.url, key: m.key })));
      }
      setForm((f) => ({ ...f, images: [...f.images, ...uploaded] }));
    } catch (e) {
      if (AUTH_BYPASS) {
        // Test mode has no media backend: show local previews so the form can still be tried.
        setForm((f) => ({ ...f, images: [...f.images, ...files.map((file) => ({ url: URL.createObjectURL(file) }))] }));
        toast({ title: "Upload unavailable in test mode", description: "Showing local previews instead." });
      } else {
        toast({ variant: "destructive", title: "Photo upload failed", description: (e as Error).message });
      }
    } finally {
      setDirty(true);
      setUploading(false);
    }
  };

  // ═══════════════════════════════════════════════════════════
  // 9. Save, approve, reject
  // ═══════════════════════════════════════════════════════════
  const checklist = getChecklist(form, groups);
  const readyToPublish = checklist.every((c) => c.done);

  const save = async (publish: boolean) => {
    const problems = validateForm(form, groups, publish);
    setErrors(problems);
    if (Object.keys(problems).length) {
      toast({
        variant: "destructive",
        title: publish ? "Not ready to publish" : "Check the highlighted fields",
        description: publish ? "Fix the highlighted fields, or save it as a draft." : undefined,
      });
      return;
    }

    const dto = buildCreateProductDto(form, groups, brandId, publish);
        const updateDto = buildUpdateProductDto(form, groups, brandId);

    const meta = { sellerName, categoryName: category?.name ?? currentProduct?.category?.name ?? "" };
    const res = isEdit ? await updateProduct(productId!, updateDto, meta) : await createProduct(dto, meta);

    toast(res.success ? { title: res.message } : { variant: "destructive", title: "Couldn't save", description: res.message });
    if (res.success) router.push("/products");
  };

  // After a decision, go back to the list so the next product can be reviewed.
  const handleApprove = async () => {
    const res = await approveProduct(productId!);
    toast(res.success ? { title: res.message } : { variant: "destructive", title: "Action failed", description: res.message });
    if (res.success) router.push("/products");
  };

  const handleReject = async (reason: string) => {
    const res = await rejectProduct(productId!, reason);
    toast(res.success ? { title: res.message } : { variant: "destructive", title: "Action failed", description: res.message });
    if (res.success) router.push("/products");
    return res.success;
  };

  // ═══════════════════════════════════════════════════════════
  // 10. Values shown on screen
  // ═══════════════════════════════════════════════════════════
  const slugPreview = currentProduct?.slug ?? (form.name.trim() ? productSlug(brandName, form.name) : "");
  const metaTitleFallback = defaultMetaTitle(form.name, brandName);
  const metaDescFallback = defaultMetaDescription(form.description);

  const stockRows = form.variants
    .map((v) => ({
      qty: Number.isInteger(toNumber(v.stock)) ? toNumber(v.stock) : 0,
      label: (variantFields.length ? v.options[variantFields[0].code] : v.size)?.trim() || "?",
    }))
    .filter((r) => r.qty > 0 || form.variants.length === 1);
  const totalStock = stockRows.reduce((t, r) => t + r.qty, 0);

  // ═══════════════════════════════════════════════════════════
  // 11. Screen
  // ═══════════════════════════════════════════════════════════
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-6 text-[#1F1A17]">
      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link href="/products" className="text-[13px] text-[#A9461F] no-underline hover:text-[#7E3216]">
            ← Products
          </Link>
          <h1 className="m-0 text-[26px] font-bold">{isEdit ? form.name || "Edit product" : "Add product for a seller"}</h1>
          <p className={ds.sub}>
            {readOnly
              ? "Check the details below, then approve or reject the product."
              : "The product belongs to the seller’s brand and shows in their vendor portal."}
          </p>
        </div>

        {readOnly ? (
          <div className="flex flex-wrap items-center gap-2.5">
            {currentProduct && (
              <StatusBadge tone={productStatusToneMap[currentProduct.status]}>
                {productStatusLabelMap[currentProduct.status]}
              </StatusBadge>
            )}
            {currentProduct && currentProduct.status !== "REJECTED" && (
              <button type="button" disabled={saving} className={cn(ds.btn, ds.ghost)} onClick={() => setRejectOpen(true)}>
                Reject
              </button>
            )}
            {currentProduct && currentProduct.status !== "APPROVED" && (
              <button type="button" disabled={saving} className={cn(ds.btn, ds.primary)} onClick={handleApprove}>
                {saving ? "Approving..." : "Approve"}
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            {dirty && <StatusBadge tone="warning">Not saved</StatusBadge>}
            {/* <button type="button" disabled={saving} className={cn(ds.btn, ds.ghost)} onClick={() => save(false)}>
              Save draft
            </button> */}
            <button
              type="button"
              disabled={saving}
              className={cn(ds.btn, ds.primary)}
              title={readyToPublish ? undefined : "Some items in “Before publishing” are not done yet"}
              onClick={() => save(true)}
            >
              {saving ? "Saving..." : "Save & publish"}
            </button>
          </div>
        )}
      </div>

      {readOnly && currentProduct?.rejectionReason && (
        <p role="status" className="m-0 rounded-[10px] bg-[#FDE5E5] px-4 py-3 text-sm text-[#A12A2A]">
          <span className="font-semibold">Rejected:</span> {currentProduct.rejectionReason}
        </p>
      )}

      {/* In review mode the whole form is disabled through this fieldset. */}
      <fieldset
        disabled={readOnly}
        className={cn(
          "m-0 flex min-w-0 flex-wrap items-start gap-6 border-0 p-0",
          readOnly &&
            "[&_:disabled]:cursor-default [&_:disabled]:opacity-100 [&_input:disabled]:bg-[#FBF8F6] [&_input:disabled]:text-[#1F1A17] [&_textarea:disabled]:bg-[#FBF8F6] [&_textarea:disabled]:text-[#1F1A17]",
        )}
      >
        {/* ════════ Main column ════════ */}
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          {/* ── Seller and brand ─────────────────────────── */}
          <FormCard id="h-seller" title="Seller and brand">
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
              <div className="flex min-w-0 flex-col gap-1.5">
                <FieldLabel htmlFor="p-seller" required>
                  Seller
                </FieldLabel>
                <Select value={form.sellerId} onValueChange={changeSeller} disabled={isEdit}>
                  <SelectTrigger id="p-seller" className={selectClass} aria-invalid={!!errors.sellerId}>
                    <SelectValue placeholder="Choose a seller" />
                  </SelectTrigger>
                  <SelectContent>
                    {sellers.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                    {/* The product's own seller, if it isn't in the approved list */}
                    {currentProduct && !sellers.some((s) => s.id === currentProduct.sellerId) && (
                      <SelectItem value={currentProduct.sellerId}>{currentProduct.sellerName}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <FieldError>{errors.sellerId}</FieldError>
                <FieldHint>{isEdit ? "A product can't be moved to another seller." : "Approved, live sellers only."}</FieldHint>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <FieldLabel>Brand</FieldLabel>
                <div className={ds.readOnly}>
                  {brand?.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`${process.env.NEXT_PUBLIC_MEDIA_BASE_URL}${brand.logoUrl}`} alt="" className="h-[26px] w-[26px] flex-none rounded-md object-cover" />
                  ) : (
                    <span aria-hidden="true" className="h-[26px] w-[26px] flex-none rounded-md bg-[#E3D4CA]" />
                  )}
                  <span className={cn("truncate font-medium", form.sellerId ? "text-[#1F1A17]" : "text-[#8A7B73]")}>
                    {form.sellerId ? brandName || "—" : "Choose a seller first"}
                  </span>
                </div>
                <FieldHint>Each seller has one brand, filled in from the chosen seller. Nothing to pick.</FieldHint>
              </div>
            </div>
          </FormCard>

          {/* ── Details ──────────────────────────────────── */}
          <FormCard id="h-details" title="Details">
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="p-name" required>
                Product name
              </FieldLabel>
              <input
                id="p-name"
                className={ds.input}
                value={form.name}
                aria-invalid={!!errors.name}
                onChange={(e) => update("name", e.target.value)}
              />
              <FieldError>{errors.name}</FieldError>
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="p-category" required>
                Category (last level)
              </FieldLabel>
              <ProductCategoryField
                categories={categories}
                value={form.categoryId}
                error={errors.categoryId}
                onSelectCategory={changeCategory}
              />
              <FieldHint>Only categories without sub-categories can be picked. Picking one loads its fields below.</FieldHint>
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="p-desc" required>
                Description
              </FieldLabel>
              <textarea
                id="p-desc"
                className={ds.textarea}
                value={form.description}
                aria-invalid={!!errors.description}
                onChange={(e) => update("description", e.target.value)}
              />
              <FieldError>{errors.description}</FieldError>
            </div>

            <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
              <div className="flex min-w-0 flex-col gap-1.5">
                <FieldLabel htmlFor="p-material">Material</FieldLabel>
                <input id="p-material" className={ds.input} value={form.material} onChange={(e) => update("material", e.target.value)} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <FieldLabel htmlFor="p-care">Care instructions</FieldLabel>
                <input
                  id="p-care"
                  className={ds.input}
                  placeholder="e.g. Dry clean only"
                  value={form.care}
                  onChange={(e) => update("care", e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5" role="group" aria-labelledby="p-disp">
              <FieldLabel id="p-disp" required>
                Dispatch time (days)
              </FieldLabel>
              <div className="flex flex-wrap items-center gap-3">
                {(
                  [
                    ["dispatchMin", "From"],
                    ["dispatchMax", "To"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="flex items-center gap-2">
                    <label htmlFor={`p-${key}`} className="text-[13px] text-[#6B5E57]">
                      {label}
                    </label>
                    <input
                      id={`p-${key}`}
                      type="number"
                      min={0}
                      max={MAX_DISPATCH_DAYS}
                      step={1}
                      inputMode="numeric"
                      className={cn(ds.input, "w-24")}
                      value={form[key]}
                      aria-invalid={!!errors.dispatch}
                      onChange={(e) => {
                        update(key, e.target.value);
                        clearError("dispatch");
                      }}
                    />
                  </div>
                ))}
              </div>
              <FieldError>{errors.dispatch}</FieldError>
              <FieldHint>0 to {MAX_DISPATCH_DAYS} days. &ldquo;To&rdquo; must not be less than &ldquo;From&rdquo;.</FieldHint>
            </div>
          </FormCard>

          {/* ── Category attributes ──────────────────────── */}
          {form.categoryId && (loadingFields || detailFields.length > 0) && (
            <ProductAttributesCard
              fields={detailFields}
              values={form.attributes}
              loading={loadingFields}
              // errors are stored as "attr:fabric"; the card wants just "fabric"
              errors={Object.fromEntries(
                Object.entries(errors)
                  .filter(([k]) => k.startsWith("attr:"))
                  .map(([k, v]) => [k.slice(5), v]),
              )}
              onChange={(code, value) => {
                setDirty(true);
                setForm((f) => {
                  const attributes = { ...f.attributes };
                  if (value === undefined) delete attributes[code];
                  else attributes[code] = value;
                  return { ...f, attributes };
                });
                clearError(`attr:${code}`);
              }}
            />
          )}

          {/* ── Variants ─────────────────────────────────── */}
          <FormCard
            id="h-var"
            title="Variants"
            description={
              variantFields.length
                ? `The ${variantFields.map((f) => f.name).join(" and ")} column${variantFields.length > 1 ? "s come" : " comes"} from the category.`
                : "One row for each size and colour you sell."
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse">
                <thead>
                  <tr>
                    {variantFields.length ? (
                      variantFields.map((f) => (
                        <th key={f.id} scope="col" className={thClass}>
                          {f.name}
                          {f.isRequired !== false && <span className={ds.req}> *</span>}
                        </th>
                      ))
                    ) : (
                      <th scope="col" className={thClass}>
                        Size <span className={ds.req}>*</span>
                      </th>
                    )}
                    {!hasColourField && (
                      <th scope="col" className={thClass}>
                        Colour
                      </th>
                    )}
                    <th scope="col" className={thClass}>
                      SKU <span className={ds.req}>*</span>
                    </th>
                    <th scope="col" className={thClass}>
                      Stock (pieces) <span className={ds.req}>*</span>
                    </th>
                    <th scope="col" className={thClass}>
                      Price (Rs) <span className={ds.req}>*</span>
                    </th>
                    <th scope="col" className={thClass}>
                      Original price (Rs)
                    </th>
                    <th scope="col" className={thClass}>
                      Barcode
                    </th>
                    <th scope="col" className={thClass}>
                      <span className="sr-only">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {form.variants.map((v, i) => {
                    const row = i + 1;
                    return (
                      <tr key={v.id}>
                        {/* Size column(s): from the category, or a plain Size box */}
                        {variantFields.length ? (
                          variantFields.map((f) => (
                            <td key={f.id} className={tdClass}>
                              {f.options?.length ? (
                                <Select value={v.options[f.code] ?? ""} onValueChange={(val) => setVariantOption(v, f, val)}>
                                  <SelectTrigger aria-label={`${f.name}, row ${row}`} className={cn(cellSelectClass, "min-w-[90px]")}>
                                    <SelectValue placeholder="Choose" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {f.options.map((o) => (
                                      <SelectItem key={o} value={o}>
                                        {o}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <input
                                  aria-label={`${f.name}, row ${row}`}
                                  className={cn(ds.cellInput, "min-w-[90px]")}
                                  value={v.options[f.code] ?? ""}
                                  onChange={(e) => setVariantOption(v, f, e.target.value)}
                                />
                              )}
                            </td>
                          ))
                        ) : (
                          <td className={tdClass}>
                            <input
                              aria-label={`Size, row ${row}`}
                              className={cn(ds.cellInput, "min-w-[80px]")}
                              value={v.size}
                              onChange={(e) => updateVariant(v.id, { size: e.target.value })}
                            />
                          </td>
                        )}
                        {!hasColourField && (
                          <td className={tdClass}>
                            <input
                              aria-label={`Colour, row ${row}`}
                              className={cn(ds.cellInput, "min-w-[90px]")}
                              value={v.colour}
                              onChange={(e) => updateVariant(v.id, { colour: e.target.value })}
                            />
                          </td>
                        )}
                        <td className={tdClass}>
                          <input
                            aria-label={`SKU, row ${row}`}
                            className={cn(ds.cellInput, "min-w-[120px]")}
                            value={v.sku}
                            onChange={(e) => updateVariant(v.id, { sku: e.target.value })}
                          />
                        </td>
                        <td className={tdClass}>
                          <input
                            aria-label={`Stock, row ${row}`}
                            type="number"
                            min={0}
                            step={1}
                            inputMode="numeric"
                            className={cn(ds.cellInput, "max-w-24")}
                            value={v.stock}
                            onChange={(e) => updateVariant(v.id, { stock: e.target.value })}
                          />
                        </td>
                        <td className={tdClass}>
                          <input
                            aria-label={`Price, row ${row}`}
                            type="number"
                            min={1}
                            inputMode="numeric"
                            className={cn(ds.cellInput, "min-w-[100px]")}
                            value={v.price}
                            onChange={(e) => updateVariant(v.id, { price: e.target.value })}
                          />
                        </td>
                        <td className={tdClass}>
                          <input
                            aria-label={`Original price, row ${row}`}
                            type="number"
                            min={1}
                            inputMode="numeric"
                            placeholder="Optional"
                            className={cn(ds.cellInput, "min-w-[100px]")}
                            value={v.compareAtPrice}
                            onChange={(e) => updateVariant(v.id, { compareAtPrice: e.target.value })}
                          />
                        </td>
                        <td className={tdClass}>
                          <input
                            aria-label={`Barcode, row ${row}`}
                            placeholder="Optional"
                            className={cn(ds.cellInput, "min-w-[110px]")}
                            value={v.barcode}
                            onChange={(e) => updateVariant(v.id, { barcode: e.target.value })}
                          />
                        </td>
                        <td className={tdClass}>
                          <button
                            type="button"
                            aria-label={`Remove row ${row}`}
                            disabled={form.variants.length === 1}
                            className="grid h-10 w-10 cursor-pointer place-items-center border-0 bg-transparent text-[#8A7B73] hover:text-[#B3261E] disabled:cursor-not-allowed disabled:opacity-40"
                            onClick={() => update("variants", form.variants.filter((x) => x.id !== v.id))}
                          >
                            <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.8} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <FieldError>{errors.variants}</FieldError>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 rounded-lg border border-[#D6E6F4] bg-[#F5F9FD] px-3.5 py-3 text-[13px] leading-normal text-[#24425E]">
              <span>
                <b className="text-[15px]">
                  Total stock: {totalStock} {totalStock === 1 ? "piece" : "pieces"}
                </b>
                {stockRows.length > 0 && totalStock > 0 && <> ({stockRows.map((r) => `${r.qty} ${r.label}`).join(" + ")})</>}
              </span>
              <span>Stock is kept per size. 0 means that size shows &ldquo;Out of stock&rdquo; on the storefront.</span>
              <span>To change stock later, use the Inventory screen; it doesn&apos;t need a review.</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={form.variants.length >= MAX_VARIANTS}
                className={cn(ds.btn, ds.soft)}
                onClick={() => update("variants", [...form.variants, emptyVariant()])}
              >
                + Add variant
              </button>
              <FieldHint>SKU: letters, digits, . - _ only, unique for this seller. Price in rupees. 1 to {MAX_VARIANTS} variants.</FieldHint>
            </div>
          </FormCard>

          {/* ── SEO ──────────────────────────────────────── */}
          <FormCard
            id="h-seo"
            title="Search engine listing"
            description="How the product looks on Google and when its link is shared. Leave empty to use the product name and description."
          >
            <SeoPreview
              slug={slugPreview}
              title={form.metaTitle.trim() || metaTitleFallback}
              description={form.metaDescription.trim() || metaDescFallback}
            />
            <div className="flex flex-col gap-1.5">
              <FieldLabel>Product URL</FieldLabel>
              <div className={cn(ds.readOnly, "whitespace-nowrap")}>
                <span className="truncate">aariee.com/products/{slugPreview || "brand-product-name"}</span>
              </div>
              <FieldHint>Made by the server from the brand and product name when you save. It can&apos;t be typed.</FieldHint>
            </div>
            <CountedField
              id="p-meta-title"
              label="Meta title"
              max={META_TITLE_MAX}
              value={form.metaTitle}
              placeholder={metaTitleFallback || "Product name | Brand"}
              error={errors.metaTitle}
              onChange={(v) => update("metaTitle", v)}
            />
            <CountedField
              id="p-meta-description"
              label="Meta description"
              max={META_DESCRIPTION_MAX}
              multiline
              value={form.metaDescription}
              placeholder={metaDescFallback || "A short line that makes people click"}
              error={errors.metaDescription}
              hint={`Up to ${META_TITLE_MAX} characters for the title and ${META_DESCRIPTION_MAX} for the description; Google cuts longer text.`}
              onChange={(v) => update("metaDescription", v)}
            />
          </FormCard>
        </div>

        {/* ════════ Side column ════════ */}
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-6">
          {/* ── Photos ───────────────────────────────────── */}
          <ProductPhotosCard
            images={form.images}
            uploading={uploading}
            readOnly={readOnly}
            error={errors.images}
            onAdd={addImages}
            onChange={(images) => update("images", images)}
          />


           {/* ── Collections ──────────────────────────────── */}
      <ProductCollectionsCard
  collections={product?.collections ?? []}
  value={form.collectionIds}
  readOnly={readOnly}
  error={errors.collectionIds}
  onChange={(ids) => update("collectionIds", ids)}
/>

          {/* ── Size chart ───────────────────────────────── */}
          <FormCard id="h-sc" title="Size chart" description="Charts belong to the brand and are shared by its products. Needed to publish.">
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="p-chart">Choose a chart</FieldLabel>
              <Select value={form.sizeChartId} onValueChange={(v) => update("sizeChartId", v)} disabled={!form.sellerId}>
                <SelectTrigger id="p-chart" className={selectClass} aria-invalid={!!errors.sizeChartId}>
                  <SelectValue
                    placeholder={!form.sellerId ? "Choose a seller first" : brandCharts.length ? "Choose a chart" : "No charts yet"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {brandCharts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({c.unit === "CM" ? "cm" : "inch"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError>{errors.sizeChartId}</FieldError>
            </div>

            {/* Preview of the chosen chart */}
            {chosenChart && chosenChart.columns?.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse rounded-lg bg-[#FBF8F6] text-[13px]">
                  <thead>
                    <tr>
                      {chosenChart.columns.map((c) => (
                        <th key={c} scope="col" className="whitespace-nowrap px-2.5 pb-1.5 pt-2.5 text-left text-xs font-semibold text-[#6B5E57]">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {chosenChart.rows.map((r, i) => (
                      <tr key={i}>
                        {r.map((val, j) => (
                          <td key={j} className={cn("px-2.5 py-1.5", i === chosenChart.rows.length - 1 && "pb-2.5")}>
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!readOnly && (
              <button
                type="button"
                disabled={!brandId}
                title={!brandId ? "Choose a seller with a brand first" : undefined}
                className={cn(ds.btn, ds.soft)}
                onClick={() => setChartDialogOpen(true)}
              >
                + New size chart
              </button>
            )}
          </FormCard>

          {/* ── Checklist ────────────────────────────────── */}
          <FormCard id="h-check" title={readOnly ? "Review checklist" : "Before publishing"}>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
              {checklist.map((c) => (
                <li key={c.label} className={cn("flex items-center gap-2.5", !c.done && "text-[#8C2A1B]")}>
                  {c.done ? (
                    <Check className="h-[18px] w-[18px] flex-none text-[#2E7D4F]" strokeWidth={2.2} role="img" aria-label="Done" />
                  ) : (
                    <X className="h-[18px] w-[18px] flex-none text-[#B3261E]" strokeWidth={2.2} role="img" aria-label="Missing" />
                  )}
                  {c.label}
                </li>
              ))}
            </ul>
            {!readOnly && (
              <FieldHint>
                Save draft works any time. Save &amp; publish puts the product live at once; the seller must be approved and the brand active.
              </FieldHint>
            )}
          </FormCard>
        </aside>
      </fieldset>

      {/* ── Dialogs ──────────────────────────────────────── */}
      <ReasonDialog
        open={rejectOpen}
        title={`Reject ${form.name || "product"}`}
        description="The seller sees this reason and can fix the product and submit it again."
        confirmLabel="Reject product"
        saving={saving}
        requiredMessage="Add a reason so the seller knows what to fix"
        onClose={() => setRejectOpen(false)}
        onConfirm={handleReject}
      />

      <SizeChartDialog
        open={chartDialogOpen}
        brandId={brandId ?? ""}
        brandName={brandName || "this brand"}
        saving={savingChart}
        onClose={() => setChartDialogOpen(false)}
        onSave={async (dto) => {
          const res = await createChart(dto);
          if (!res.success || !res.chart) return res.message;
          update("sizeChartId", res.chart.id);
          toast({ title: `${res.chart.name} saved and chosen` });
          return res.chart;
        }}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Small pieces used only on this page
// ─────────────────────────────────────────────────────────────

const thClass = "whitespace-nowrap pb-2 pr-2 text-left align-bottom text-xs font-semibold text-[#6B5E57]";
const tdClass = "py-1.5 pr-2 align-middle";

type CountedFieldProps = {
  id: string;
  label: string;
  max: number;
  value: string;
  placeholder?: string;
  error?: string;
  hint?: string;
  multiline?: boolean;
  onChange: (value: string) => void;
};

/** Text field with a live "n / max" count that turns red past the limit. */
function CountedField({ id, label, max, value, placeholder, error, hint, multiline, onChange }: CountedFieldProps) {
  const length = value.trim().length;
  const over = length > max;
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel
        htmlFor={id}
        extra={
          <span className={cn("text-xs font-normal tabular-nums", over ? "font-medium text-[#B3261E]" : "text-[#6B5E57]")}>
            {length} / {max}
          </span>
        }
      >
        {label}
      </FieldLabel>
      {multiline ? (
        <textarea
          id={id}
          className={cn(ds.textarea, "min-h-20")}
          value={value}
          placeholder={placeholder}
          aria-invalid={over || !!error}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          className={ds.input}
          value={value}
          placeholder={placeholder}
          aria-invalid={over || !!error}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      <FieldError>{error}</FieldError>
      {hint && <FieldHint>{hint}</FieldHint>}
    </div>
  );
}