"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Plus, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Switch } from "@/components/ui/Switch";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/useToast";
import { mediaApi } from "@/shared/api/media.api";
import { useProductsStore } from "@/features/products/products.store";
import { Seller } from "@/features/sellers/sellers.types";
import { useSellersStore } from "@/features/sellers/sellers.store";
import { AdminBannerItem, CreateBannerDto, EditStamp } from "../banner.types";
import { MAX_BANNER_PRODUCTS, brandUrl, formatStamp, isSaleRunning } from "../../settings.helpers";
import { useBannerStore } from "../banner.store";

type HomeBannerTabProps = {
  stamp?: EditStamp;
  saving: boolean;
};

type BannerMode = "PROMOTIONAL" | "BRAND";

type BannerFormState = {
  mode: BannerMode;
  title: string;
  subtitle: string;
  imageKey: string;
  previewUrl: string | null;
  productIds: string[];
  sortOrder: string;
  ctaLabel: string;
  market: string;
  isActive: boolean;
  /** Brand banners only: the brand the banner links to. */
  brandId: string;
  brandName: string;
};

/** A picked product's name and brand, kept so its chip still shows when the list changes. */
type PickedProduct = { id: string; name: string; brandName?: string };

const EMPTY_FORM: BannerFormState = {
  mode: "PROMOTIONAL",
  title: "",
  subtitle: "",
  imageKey: "",
  previewUrl: null,
  productIds: [],
  sortOrder: "1",
  ctaLabel: "Shop now",
  market: "PK",
  isActive: true,
  brandId: "",
  brandName: "",
};

/** "All brands" in the promotional brand filter. Radix Select can't use "" as a value. */
const ALL_BRANDS = "ALL";

const labelClass = "mb-1.5 block text-[13px] font-normal text-muted-foreground";

const brandOf = (s?: Seller) => s?.brand ?? s?.brands?.[0] ?? null;

/** Brand name from a product, whichever field the API used. */
const productBrandName = (p: any): string | undefined =>
  p?.brand?.name ?? p?.brandName ?? p?.sellerName ?? undefined;

const resolveMediaSrc = (keyOrUrl?: string | null): string | null => {
  if (!keyOrUrl) return null;
  if (keyOrUrl.startsWith("http://") || keyOrUrl.startsWith("https://") || keyOrUrl.startsWith("blob:")) {
    return keyOrUrl;
  }
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? process.env.NEXT_PUBLIC_MEDIA_URL ?? "";
  return base ? `${base.replace(/\/$/, "")}/${keyOrUrl.replace(/^\//, "")}` : null;
};

export function HomeBannerTab({ stamp, saving }: HomeBannerTabProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  // ═══════════════════════════════════════════════════════════
  // State
  // ═══════════════════════════════════════════════════════════
  const [form, setForm] = useState<BannerFormState>(EMPTY_FORM);
  const [editingBanner, setEditingBanner] = useState<AdminBannerItem | null>(null);
  const [showEditor, setShowEditor] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Product picker
  const [productSearch, setProductSearch] = useState("");
  /** Promotional only: which brand's products to search. Not saved on the banner. */
  const [promoBrandId, setPromoBrandId] = useState<string>(ALL_BRANDS);
  /** Every picked product by id, so chips keep their names when the list below changes. */
  const [picked, setPicked] = useState<Record<string, PickedProduct>>({});

  const { sellers: storeSellers, fetchSellers } = useSellersStore();
  const { products: catalogProducts, loading: loadingCatalogProducts, fetchProducts } = useProductsStore();
  const {
    banners,
    loadingBanners,
    fetchBanners,
    bannerProducts,
    loadingBannerProducts,
    createBanner,
    updateBanner,
    deleteBanner,
    fetchBannerProducts,
    clearBannerProducts,
    toggleBannerStatus,
  } = useBannerStore();

  useEffect(() => {
    fetchSellers({ status: "APPROVED", page: 1, limit: 100 });
    fetchBanners({ market: "PK", page: 1, limit: 20 });
  }, [fetchSellers, fetchBanners]);

  // ═══════════════════════════════════════════════════════════
  // Brands
  // ═══════════════════════════════════════════════════════════
  const approvedSellers = useMemo(
    () => (storeSellers ?? []).filter((s) => s.status === "APPROVED"),
    [storeSellers],
  );

  /** One option per brand; the value is the brand id. */
  const brandOptions = useMemo(() => {
    const list = approvedSellers.flatMap((s) => {
      const b = brandOf(s);
      if (!b) return []; // a seller without a brand can't have a brand banner
      return [{ value: b.id, label: (b.name ?? s.name) + (isSaleRunning(s) ? " · on sale" : "") }];
    });
    // Editing a banner whose brand isn't in the loaded list yet: add it, so the dropdown can show it.
    if (form.brandId && !list.some((o) => o.value === form.brandId)) {
      list.unshift({ value: form.brandId, label: form.brandName || "Current brand" });
    }
    return list;
  }, [approvedSellers, form.brandId, form.brandName]);

  /** Promotional filter: "All brands" first, then every brand. */
  const promoBrandOptions = useMemo(
    () => [{ value: ALL_BRANDS, label: "All brands" }, ...brandOptions],
    [brandOptions],
  );

  /** Brand id → plain brand name (no "on sale"), for chips. */
  const brandNameById = useMemo(() => {
    const map: Record<string, string> = {};
    approvedSellers.forEach((s) => {
      const b = brandOf(s);
      if (b) map[b.id] = b.name ?? s.name;
    });
    if (form.brandId && form.brandName && !map[form.brandId]) map[form.brandId] = form.brandName;
    return map;
  }, [approvedSellers, form.brandId, form.brandName]);

  /** The seller behind the brand banner's brand, if loaded (for the "Opens …" link). */
  const selectedSeller = useMemo(
    () => approvedSellers.find((s) => brandOf(s)?.id === form.brandId),
    [approvedSellers, form.brandId],
  );

  const resolvedBrandId = form.brandId;

  /**
   * Whose products the picker shows:
   * - Brand banner: always the banner's brand.
   * - Promotional: the brand chosen in the filter, or "" for all brands.
   */
  const pickerBrandId =
    form.mode === "BRAND" ? form.brandId : promoBrandId === ALL_BRANDS ? "" : promoBrandId;

  // ═══════════════════════════════════════════════════════════
  // Load products for the picker
  // ═══════════════════════════════════════════════════════════
  useEffect(() => {
    if (!showEditor) return;
    const search = productSearch.trim();

    // Brand banner with no brand yet: nothing to list.
    if (form.mode === "BRAND" && !pickerBrandId) {
      clearBannerProducts();
      return;
    }
    // All brands and nothing typed: too many products to list, wait for a search.
    if (!pickerBrandId && !search) return;

    // Wait while the user is typing; load at once when only the brand changed.
    const timer = setTimeout(
      () => {
        if (pickerBrandId) {
          void fetchBannerProducts({ brandId: pickerBrandId, search, page: 1, limit: 20 });
        } else {
          fetchProducts(1, 20, { status: "APPROVED" }, search);
        }
      },
      search ? 250 : 0,
    );
    return () => clearTimeout(timer);
  }, [showEditor, form.mode, pickerBrandId, productSearch, fetchBannerProducts, fetchProducts, clearBannerProducts]);

  /** The products the picker list shows right now. */
  const availableProducts = useMemo(() => {
    if (pickerBrandId) return bannerProducts ?? [];
    return productSearch.trim() ? catalogProducts ?? [] : [];
  }, [pickerBrandId, bannerProducts, catalogProducts, productSearch]);

  const isProductsLoading = pickerBrandId ? loadingBannerProducts : loadingCatalogProducts;

  // ═══════════════════════════════════════════════════════════
  // Picking products
  // ═══════════════════════════════════════════════════════════
  const toggleProduct = (p: any) => {
    const has = form.productIds.includes(p.id);
    if (!has && form.productIds.length >= MAX_BANNER_PRODUCTS) return;

    setForm((prev) => ({
      ...prev,
      productIds: has ? prev.productIds.filter((x) => x !== p.id) : [...prev.productIds, p.id],
    }));

    if (!has) {
      // Remember the name and brand now, while the product is in the list.
      setPicked((prev) => ({
        ...prev,
        [p.id]: {
          id: p.id,
          name: p.name,
          brandName: productBrandName(p) ?? (pickerBrandId ? brandNameById[pickerBrandId] : undefined),
        },
      }));
    }
  };

  const removePicked = (id: string) =>
    setForm((prev) => ({ ...prev, productIds: prev.productIds.filter((x) => x !== id) }));

  /** Clears everything about the product picker. */
  const resetPicker = () => {
    setProductSearch("");
    setPromoBrandId(ALL_BRANDS);
    setPicked({});
    clearBannerProducts();
  };

  // ═══════════════════════════════════════════════════════════
  // Form actions
  // ═══════════════════════════════════════════════════════════
  const handleModeChange = (nextMode: BannerMode) => {
    resetPicker();
    setForm((prev) => ({
      ...prev,
      mode: nextMode,
      productIds: [],
      brandId: "",
      brandName: "",
      ctaLabel:
        nextMode === "BRAND"
          ? prev.ctaLabel === "Shop now" || !prev.ctaLabel
            ? "Shop all"
            : prev.ctaLabel
          : prev.ctaLabel === "Shop all" || !prev.ctaLabel
            ? "Shop now"
            : prev.ctaLabel,
    }));
  };

  /** Brand banner: a new brand means its own products, so the old picks go. */
  const handleBannerBrandChange = (v: string) => {
    if (v === form.brandId) return;
    const seller = approvedSellers.find((s) => brandOf(s)?.id === v);
    setProductSearch("");
    setPicked({});
    clearBannerProducts();
    setForm((p) => ({
      ...p,
      brandId: v,
      brandName: brandOf(seller)?.name ?? seller?.name ?? "",
      productIds: [],
    }));
  };

  /** Promotional: switching the filter brand keeps everything already picked. */
  const handlePromoBrandChange = (v: string) => {
    if (v === promoBrandId) return;
    setProductSearch("");
    clearBannerProducts();
    setPromoBrandId(v);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const localPreview = URL.createObjectURL(file);
    setUploading(true);

    try {
      const uploaded = await mediaApi.uploadFile(file, { fieldName: "file" });
      setForm((prev) => ({
        ...prev,
        imageKey: uploaded.key,
        previewUrl: uploaded.url ?? localPreview,
      }));
      toast({ title: "Image uploaded" });
    } catch (err: any) {
      const message = err?.response?.data?.message ?? err?.message ?? "Image upload failed";
      toast({ variant: "destructive", title: "Upload failed", description: message });
    } finally {
      setUploading(false);
    }
  };

  const openNewForm = () => {
    setEditingBanner(null);
    resetPicker();
    setForm(EMPTY_FORM);
    setShowEditor(true);
  };

  const handleEditBanner = (item: AdminBannerItem) => {
    const isBrandBanner = item.link?.type === "BRAND" || Boolean(item.brandId);
    // TODO: check the field name the banner GET uses for the brand object.
    const brand = (item as any).brand as { id?: string; name?: string } | undefined;

    const selectedIds = item.productIds?.length ? item.productIds : item.products?.map((p) => p.id) ?? [];

    resetPicker();
    // The banner's own products become chips straight away.
    setPicked(
      Object.fromEntries(
        (item.products ?? []).map((p: any) => [p.id, { id: p.id, name: p.name, brandName: productBrandName(p) }]),
      ),
    );

    setEditingBanner(item);
    setForm({
      mode: isBrandBanner ? "BRAND" : "PROMOTIONAL",
      title: item.title ?? "",
      subtitle: item.subtitle ?? "",
      imageKey: item.imageKey || item.image || "",
      previewUrl: resolveMediaSrc(item.image || item.imageKey),
      productIds: selectedIds,
      sortOrder: String(item.sortOrder ?? 1),
      ctaLabel: item.ctaLabel || (isBrandBanner ? "Shop all" : "Shop now"),
      market: "PK",
      isActive: item.isActive,
      brandId: item.brandId ?? brand?.id ?? "",
      brandName: brand?.name ?? item.link?.target?.name ?? "",
    });
    setShowEditor(true);
  };

  const handleDeleteBanner = async (item: AdminBannerItem) => {
    setDeletingId(item.id);
    try {
      const res = await deleteBanner(item.id);
      toast(
        res.success
          ? { title: res.message }
          : { variant: "destructive", title: "Couldn't delete banner", description: res.message },
      );
      if (res.success) {
        if (editingBanner?.id === item.id) openNewForm();
        fetchBanners({ market: "PK", page: 1, limit: 20 });
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      toast({ variant: "destructive", title: "Title required", description: "Please enter a banner title." });
      return;
    }
    if (!form.imageKey) {
      toast({ variant: "destructive", title: "Image required", description: "Please upload a hero image first." });
      return;
    }

    let dto: CreateBannerDto;

    if (form.mode === "PROMOTIONAL") {
      dto = {
        bannerType: "PROMOTIONAL",
        title: form.title.trim(),
        subtitle: form.subtitle.trim() || undefined,
        imageKey: form.imageKey,
        linkType: "URL",
        productIds: form.productIds,
        ctaLabel: form.ctaLabel.trim() || "Shop now",
        market: form.market.trim() || "PK",
      };
    } else {
      if (!resolvedBrandId) {
        toast({ variant: "destructive", title: "Brand required", description: "Please select an approved brand." });
        return;
      }
      const sort = Number(form.sortOrder);
      dto = {
        title: form.title.trim(),
        subtitle: form.subtitle.trim() || undefined,
        imageKey: form.imageKey,
        linkType: "BRAND",
        brandId: resolvedBrandId,
        productIds: form.productIds,
        ctaLabel: form.ctaLabel.trim() || "Shop all",
        sortOrder: Number.isFinite(sort) && form.sortOrder.trim() !== "" ? sort : 1,
        market: form.market.trim() || "PK",
      };
    }

    const res = editingBanner?.id
      ? await updateBanner(editingBanner.id, { ...dto, isActive: form.isActive })
      : await createBanner(dto);

    toast(
      res.success
        ? { title: res.message }
        : {
            variant: "destructive",
            title: editingBanner?.id ? "Couldn't update banner" : "Couldn't create banner",
            description: res.message,
          },
    );

    if (res.success) {
      openNewForm();
      fetchBanners({ market: "PK", page: 1, limit: 20 });
    }
  };

  const handleToggleStatus = async (item: AdminBannerItem, nextChecked?: boolean) => {
    const currentActive = Boolean(item.live ?? item.isActive);
    const nextActive = typeof nextChecked === "boolean" ? nextChecked : !currentActive;

    // Show the new state at once; the list is reloaded after the server answers.
    setForm((prev) => ({ ...prev, isActive: nextActive }));
    setEditingBanner((prev) =>
      prev && prev.id === item.id ? { ...prev, isActive: nextActive, live: nextActive } : prev,
    );
    setTogglingId(item.id);

    try {
      const res = await toggleBannerStatus(item.id, currentActive);
      toast(
        res.success
          ? { title: res.message }
          : { variant: "destructive", title: "Couldn't update status", description: res.message },
      );
      if (res.success) fetchBanners({ market: "PK", page: 1, limit: 20 });
    } finally {
      setTogglingId(null);
    }
  };

  // ═══════════════════════════════════════════════════════════
  // Values for the screen
  // ═══════════════════════════════════════════════════════════
  const previewImage = resolveMediaSrc(form.previewUrl) || resolveMediaSrc(form.imageKey);

  const showProductPicker = form.mode === "PROMOTIONAL" || (form.mode === "BRAND" && Boolean(resolvedBrandId));

  const searchText = productSearch.trim();
  const emptyMessage = pickerBrandId
    ? searchText
      ? `No product in this brand matches “${searchText}”.`
      : "This brand has no approved products yet."
    : searchText
      ? `No approved product matches “${searchText}”.`
      : "Pick a brand, or type a product name to search all brands.";

  // ═══════════════════════════════════════════════════════════
  // Screen
  // ═══════════════════════════════════════════════════════════
  return (
    <div className="flex flex-col gap-4">
      {/* ── Existing banners ─────────────────────────────── */}
      <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold">Home Banners ({banners.length})</h2>
            <p className="text-xs text-muted-foreground">
              Manage Promotional (products from any brand) and Brand (one brand + its products) banners.
            </p>
          </div>
          <Button type="button" variant="secondary" className="h-9 cursor-pointer rounded-[10px]" onClick={openNewForm}>
            <Plus /> Add Banner
          </Button>
        </div>

        {loadingBanners ? (
          <p className="text-[13px] text-muted-foreground">Loading banners...</p>
        ) : banners.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">No banners found. Create one below.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {banners.map((item) => {
              const thumb = resolveMediaSrc(item.image || item.imageKey);
              const isBrand = item.link?.type === "BRAND" || Boolean(item.brandId);
              const productNames = item.products?.map((p) => p.name).filter(Boolean) ?? [];
              const isEditing = editingBanner?.id === item.id;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex flex-col justify-between gap-3 rounded-xl border p-3.5",
                    isEditing ? "border-primary bg-accent/40" : "border-input bg-white",
                  )}
                >
                  <div className="flex items-start gap-3">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt={item.title} className="h-16 w-24 shrink-0 rounded-lg border object-cover" />
                    ) : (
                      <div className="grid h-16 w-24 shrink-0 place-items-center rounded-lg border bg-muted text-[11px] text-muted-foreground">
                        No image
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold">{item.title}</span>
                        <StatusBadge tone="info">{isBrand ? "BRAND" : item.bannerType || "PROMOTIONAL"}</StatusBadge>
                        <StatusBadge tone={item.live || item.isActive ? "success" : "warning"}>
                          {item.live || item.isActive ? "Live" : "Inactive"}
                        </StatusBadge>
                      </div>
                      {item.subtitle && <p className="truncate text-xs text-muted-foreground">{item.subtitle}</p>}
                      <p className="text-xs text-muted-foreground">
                        CTA: {item.ctaLabel || "—"} · Order: {item.sortOrder ?? 0}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        Products ({productNames.length}): {productNames.length ? productNames.join(", ") : "None"}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 border-t pt-2.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={isEditing ? "secondary" : "outline"}
                      className="cursor-pointer rounded-[10px]"
                      onClick={() => handleEditBanner(item)}
                    >
                      {isEditing ? "Editing..." : "Edit"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={deletingId === item.id || saving}
                      className="cursor-pointer rounded-[10px] text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => handleDeleteBanner(item)}
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" />
                      {deletingId === item.id ? "Deleting..." : "Delete"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* ── Create / edit form ───────────────────────────── */}
      {showEditor && (
        <Card className="flex flex-col gap-4 rounded-2xl p-[18px] shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-semibold">
                {editingBanner ? `Edit Banner: ${editingBanner.title}` : "Create Banner"}
              </h3>
              {editingBanner && <StatusBadge tone="info">Edit mode</StatusBadge>}
            </div>

            <div className="flex items-center gap-3">
              {editingBanner && (
                <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                  <Switch
                    id="edit-banner-active"
                    checked={form.isActive}
                    disabled={togglingId === editingBanner.id || saving}
                    onCheckedChange={(checked) => handleToggleStatus(editingBanner, checked)}
                    aria-label="Banner active status"
                  />
                  <label htmlFor="edit-banner-active" className="cursor-pointer">
                    {togglingId === editingBanner.id ? "Updating..." : form.isActive ? "Active" : "Inactive"}
                  </label>
                </div>
              )}

              {/* Banner type switcher (new banners only) */}
              {!editingBanner && (
                <div className="flex rounded-[10px] border bg-muted p-0.5">
                  {(["PROMOTIONAL", "BRAND"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => form.mode !== m && handleModeChange(m)}
                      className={cn(
                        "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                        form.mode === m
                          ? "bg-white text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {m === "PROMOTIONAL" ? "Promotional" : "Brand"}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-[1fr_auto]">
            <div className="flex flex-col gap-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="banner-title" className={labelClass}>
                    Title
                  </Label>
                  <Input
                    id="banner-title"
                    className="h-10 rounded-[10px] bg-white"
                    placeholder={form.mode === "PROMOTIONAL" ? "Winter promo" : "Featured: new festive edit"}
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="banner-subtitle" className={labelClass}>
                    Subtitle
                  </Label>
                  <Input
                    id="banner-subtitle"
                    className="h-10 rounded-[10px] bg-white"
                    placeholder={form.mode === "PROMOTIONAL" ? "Up to 30% off" : "Hand-embroidered from Lahore"}
                    value={form.subtitle}
                    onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                  />
                </div>
              </div>

              {form.mode === "PROMOTIONAL" ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="banner-cta" className={labelClass}>
                      CTA Label
                    </Label>
                    <Input
                      id="banner-cta"
                      className="h-10 rounded-[10px] bg-white"
                      placeholder="Shop now"
                      value={form.ctaLabel}
                      onChange={(e) => setForm((p) => ({ ...p, ctaLabel: e.target.value }))}
                    />
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <FilterSelect
                      label="Brand"
                      value={form.brandId}
                      options={brandOptions}
                      placeholder="Choose approved brand"
                      onChange={handleBannerBrandChange}
                    />
                    {selectedSeller && (
                      <p className="mt-1 text-xs text-muted-foreground">Opens {brandUrl(selectedSeller)}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="banner-cta-brand" className={labelClass}>
                      CTA Label
                    </Label>
                    <Input
                      id="banner-cta-brand"
                      className="h-10 rounded-[10px] bg-white"
                      placeholder="Shop all"
                      value={form.ctaLabel}
                      onChange={(e) => setForm((p) => ({ ...p, ctaLabel: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="banner-sort" className={labelClass}>
                      Sort Order
                    </Label>
                    <Input
                      id="banner-sort"
                      type="number"
                      min={0}
                      className="h-10 rounded-[10px] bg-white"
                      placeholder="1"
                      value={form.sortOrder}
                      onChange={(e) => setForm((p) => ({ ...p, sortOrder: e.target.value }))}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Hero image upload */}
            <div className="flex flex-col gap-2">
              <span className={labelClass + " mb-0"}>Hero image</span>
              <button
                type="button"
                disabled={uploading}
                className={cn(
                  "relative grid h-[120px] w-full cursor-pointer place-items-center overflow-hidden rounded-xl border md:w-[240px]",
                  previewImage ? "border-input" : "border-dashed border-[#D9805B] bg-accent text-[#D9805B]",
                )}
                style={previewImage ? { background: `center / cover url("${previewImage}")` } : undefined}
                onClick={() => fileRef.current?.click()}
                aria-label={previewImage ? "Change hero image" : "Upload hero image"}
              >
                {uploading ? (
                  <span className="rounded bg-white/90 px-2 py-1 text-xs font-medium text-foreground">Uploading...</span>
                ) : (
                  !previewImage && (
                    <span className="flex flex-col items-center gap-1 text-xs">
                      <ImagePlus className="h-5 w-5" /> Upload image
                    </span>
                  )
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />
              <p className="max-w-[240px] truncate text-xs text-muted-foreground">
                {form.imageKey ? `Key: ${form.imageKey}` : "Wide image, at least 1600×700."}
              </p>
            </div>
          </div>

          {/* ── Product picker ─────────────────────────────── */}
          {showProductPicker && (
            <div className="flex flex-col gap-2.5 border-t pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-semibold">
                  {form.mode === "BRAND"
                    ? `Products for ${selectedSeller?.name ?? (form.brandName || "selected brand")}`
                    : "Pick Products"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {form.productIds.length} of {MAX_BANNER_PRODUCTS} picked
                </span>
              </div>

              {/* Picked products as chips; they stay when the brand filter or search changes */}
              {form.productIds.length > 0 && (
                <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Picked products">
                  {form.productIds.map((id) => {
                    const p = picked[id];
                    return (
                      <li
                        key={id}
                        className="inline-flex min-h-8 items-center gap-1 rounded-full border border-input bg-white py-1 pl-3 pr-1 text-xs"
                      >
                        <span className="max-w-[180px] truncate font-medium">{p?.name ?? "Product"}</span>
                        {form.mode === "PROMOTIONAL" && p?.brandName && (
                          <span className="text-muted-foreground">· {p.brandName}</span>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${p?.name ?? "product"}`}
                          className="grid h-6 w-6 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                          onClick={() => removePicked(id)}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="flex flex-wrap items-end gap-3">
                {form.mode === "PROMOTIONAL" && (
                  <div className="w-full sm:w-56">
                    <FilterSelect
                      label="Brand"
                      value={promoBrandId}
                      options={promoBrandOptions}
                      onChange={handlePromoBrandChange}
                    />
                  </div>
                )}
                <div className="relative w-full max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    aria-label="Search products"
                    className="h-9 rounded-[10px] bg-white pl-8 text-xs"
                    placeholder={pickerBrandId ? "Search this brand's products..." : "Search all products..."}
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                  />
                </div>
              </div>

              {isProductsLoading ? (
                <p className="text-[13px] text-muted-foreground">Loading products...</p>
              ) : availableProducts.length === 0 ? (
                <p className="text-[13px] text-muted-foreground">{emptyMessage}</p>
              ) : (
                <ul className="grid max-h-[260px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {availableProducts.map((p: any) => {
                    const checked = form.productIds.includes(p.id);
                    const full = !checked && form.productIds.length >= MAX_BANNER_PRODUCTS;
                    const brandLabel = !pickerBrandId ? productBrandName(p) : undefined;
                    return (
                      <li key={p.id}>
                        <label
                          className={cn(
                            "flex cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 py-2 text-sm",
                            checked ? "border-primary bg-accent/50" : "border-input",
                            full && "cursor-not-allowed opacity-50",
                          )}
                        >
                          <Checkbox
                            checked={checked}
                            disabled={full}
                            onCheckedChange={() => toggleProduct(p)}
                            className="h-4 w-4 rounded"
                          />
                          <span className="min-w-0 flex-1 truncate">{p.name}</span>
                          {brandLabel && (
                            <span className="whitespace-nowrap text-xs text-muted-foreground">{brandLabel}</span>
                          )}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t pt-3">
            {editingBanner && (
              <Button type="button" variant="ghost" size="sm" className="cursor-pointer rounded-[10px]" onClick={openNewForm}>
                Cancel edit
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={saving || uploading}
              className="cursor-pointer rounded-[10px]"
              onClick={handleSubmit}
            >
              {saving ? "Saving..." : editingBanner ? "Update Banner" : "Create Banner"}
            </Button>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground">
          Last edited by {stamp?.updatedBy ?? "—"}, {formatStamp(stamp?.updatedAt)}. Every change is logged.
        </p>
      </div>
    </div>
  );
}