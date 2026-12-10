"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Switch } from "@/components/ui/Switch";
import { formatPKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/useToast";
import { mediaApi } from "@/shared/api/media.api";
import { Product } from "@/features/products/products.types";
import { getProductPrice } from "@/features/products/products.helpers";
import { Seller } from "@/features/sellers/sellers.types";
import { useSellersStore } from "@/features/sellers/sellers.store";
import { useSettingsStore } from "../settings.store";
import { BannersApi } from "../settings.api";
import {
  AdminBannerItem,
  BannerSlide,
  CreateBannerDto,
  EditStamp,
  HomeBanner,
  
} from "../settings.types";
import {
  MAX_BANNER_PRODUCTS,
  MAX_BANNER_SLIDES,
  brandUrl,
  formatStamp,
  getSlideIssue,
  isSaleRunning,
  resolveBanner,
  resolveMediaSrc,
} from "../settings.helpers";

type Result = { success: boolean; message: string };

type HomeBannerTabProps = {
  stamp?: EditStamp;
  saving: boolean;
};

type SlideDraftFields = {
  title: string;
  subtitle: string;
  url: string;
  ctaLabel: string;
  market: string;
  imageKey: string;
};

const EMPTY_SLIDE_FIELDS: SlideDraftFields = {
  title: "",
  subtitle: "",
  url: "",
  ctaLabel: "Shop now",
  market: "PK",
  imageKey: "",
};

const EMPTY_HOME_BANNER: HomeBanner = {
  autoFillSales: true,
  rotateSeconds: 5,
  slides: [],
};

const labelClass = "mb-1.5 block text-[13px] font-normal text-muted-foreground";

const brandOf = (s?: Seller) => s?.brand ?? s?.brands?.[0] ?? null;

const newSlide = (): BannerSlide => ({
  id: `slide-${Date.now()}`,
  sellerId: "",
  heroImageUrl: null,
  productIds: [],
  startsAt: null,
  endsAt: null,
  isActive: true,
});

const getBannerProductPrice = (p: any): number => {
  if (typeof p?.priceMinor === "number") return p.priceMinor / 100;
  if (typeof p?.price === "number") return p.price;
  const fallback = getProductPrice?.(p);
  return typeof fallback === "number" && Number.isFinite(fallback) ? fallback : 0;
};


function SlideEditor({
  slide,
  index,
  count,
  sellers,
  takenSellerIds,
  savingBanner,
  initialBanner,
  onChange,
  onMove,
  onRemove,
  onCreateBanner,
  onUpdateBanner,
  onClearEditing,
}: {
  slide: BannerSlide;
  index: number;
  count: number;
  sellers: Seller[];
  takenSellerIds: Set<string>;
  savingBanner: boolean;
  initialBanner?: AdminBannerItem | null;
  onChange: (patch: Partial<BannerSlide>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onCreateBanner: (dto: CreateBannerDto) => Promise<Result & { id?: string }>;
  onUpdateBanner: (
    id: string,
    dto: Partial<CreateBannerDto> & { isActive?: boolean },
  ) => Promise<Result>;
  onClearEditing: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [brandProducts, setBrandProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const [fields, setFields] = useState<SlideDraftFields>(() =>
    initialBanner
      ? {
          title: initialBanner.title ?? "",
          subtitle: initialBanner.subtitle ?? "",
          url: initialBanner.link?.url || initialBanner.link?.path || "",
          ctaLabel: initialBanner.ctaLabel || "Shop now",
          market: "PK",
          imageKey: initialBanner.imageKey || initialBanner.image || "",
        }
      : EMPTY_SLIDE_FIELDS,
  );

  // Jab Edit button se naya banner load ho to form fields sync karein
  useEffect(() => {
    if (!initialBanner) return;
    setFields({
      title: initialBanner.title ?? "",
      subtitle: initialBanner.subtitle ?? "",
      url: initialBanner.link?.url || initialBanner.link?.path || "",
      ctaLabel: initialBanner.ctaLabel || "Shop now",
      market: "PK",
      imageKey: initialBanner.imageKey || initialBanner.image || "",
    });
  }, [initialBanner]);

  const seller = sellers.find((s) => s.id === slide.sellerId);
  const resolvedBrandId =
    brandOf(seller)?.id ?? initialBanner?.brandId ?? slide.sellerId;
  const issue = getSlideIssue(slide, seller);

  // Edit mode mein agar brandProducts mein initialBanner.products nahi hain to unhein merge rakhein
  const mergedProducts = useMemo(() => {
    const map = new Map<string, any>();
    (initialBanner?.products ?? []).forEach((item) => map.set(item.id, item));
    brandProducts.forEach((item) => map.set(item.id, item));
    return Array.from(map.values());
  }, [brandProducts, initialBanner?.products]);

  useEffect(() => {
    if (!resolvedBrandId) {
      setBrandProducts([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingProducts(true);
      try {
        const res = await BannersApi.getBannerProducts({
          brandId: resolvedBrandId,
          search: productSearch.trim(),
          page: 1,
          limit: 20,
        });
        if (cancelled) return;

        const innerData = res?.data?.data ?? res?.data ?? res;
        const list: Product[] = Array.isArray(innerData)
          ? innerData
          : Array.isArray(innerData?.data)
            ? innerData.data
            : Array.isArray(innerData?.items)
              ? innerData.items
              : Array.isArray(innerData?.products)
                ? innerData.products
                : [];
        setBrandProducts(list);
      } catch {
        if (!cancelled) setBrandProducts([]);
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [resolvedBrandId, productSearch]);

  const sellerOptions = sellers
    .filter(
      (s) =>
        (s.status === "APPROVED" && !takenSellerIds.has(s.id)) ||
        s.id === slide.sellerId,
    )
    .map((s) => ({
      value: s.id,
      label: s.name + (isSaleRunning(s) ? " · on sale" : ""),
    }));

  const toggleProduct = (id: string) => {
    const has = slide.productIds.includes(id);
    if (!has && slide.productIds.length >= MAX_BANNER_PRODUCTS) return;
    onChange({
      productIds: has
        ? slide.productIds.filter((x) => x !== id)
        : [...slide.productIds, id],
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setUploading(true);

    try {
      const uploaded = await mediaApi.uploadFile(file, {
        fieldName: "file",
      });
      setFields((prev) => ({ ...prev, imageKey: uploaded.key }));
      onChange({ heroImageUrl: uploaded.url ?? previewUrl });
      toast({ title: "Image uploaded" });
    } catch (err: any) {
      const message =
        err?.response?.data?.message ?? err?.message ?? "Image upload failed";
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: message,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitBanner = async () => {
    if (!fields.title.trim()) {
      toast({
        variant: "destructive",
        title: "Title required",
        description: "Please enter a banner title.",
      });
      return;
    }
    if (!fields.imageKey) {
      toast({
        variant: "destructive",
        title: "Image required",
        description: "Please upload a hero image first.",
      });
      return;
    }

    const dto: CreateBannerDto = {
      bannerType: initialBanner?.bannerType ?? "PROMOTIONAL",
      title: fields.title.trim(),
      subtitle: fields.subtitle.trim() || undefined,
      imageKey: fields.imageKey,
      linkType: (initialBanner?.link?.type as any) ?? "URL",
      url:
        fields.url.trim() ||
        (seller ? `https://aariy.com${brandUrl(seller)}` : undefined),
      productIds: slide.productIds,
      ctaLabel: fields.ctaLabel.trim() || "Shop now",
      market: fields.market.trim() || "PK",
    };

    const res = initialBanner?.id
      ? await onUpdateBanner(initialBanner.id, { ...dto, isActive: slide.isActive })
      : await onCreateBanner(dto);

    toast(
      res.success
        ? { title: res.message }
        : {
            variant: "destructive",
            title: initialBanner?.id ? "Couldn't update banner" : "Couldn't create banner",
            description: res.message,
          },
    );

    if (res.success && initialBanner?.id) {
      onClearEditing();
    }
  };
const previewImage =
  resolveMediaSrc(slide.heroImageUrl) || resolveMediaSrc(fields.imageKey);

  return (
    <Card className="flex flex-col gap-4 rounded-2xl p-[18px] shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-sm font-semibold">
            {index + 1}
          </span>
          <h3 className="text-[15px] font-semibold">
            {initialBanner
              ? `Editing: ${initialBanner.title}`
              : (seller?.name ?? "New slide")}
          </h3>
          {initialBanner ? (
            <StatusBadge tone="info">Edit mode</StatusBadge>
          ) : issue ? (
            <StatusBadge tone="warning">{issue}</StatusBadge>
          ) : (
            <StatusBadge tone="success">Live</StatusBadge>
          )}
        </div>
        <div className="flex items-center gap-1">
          <label className="mr-2 flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground">
            <Switch
              checked={slide.isActive}
              onCheckedChange={(v) => onChange({ isActive: v })}
              aria-label="Show this slide"
            />
            Show
          </label>
        
 
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Remove slide"
            className="cursor-pointer text-destructive"
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_auto]">
        <div className="flex flex-col gap-3">
          <div>
            <FilterSelect
              label="Brand"
              value={slide.sellerId}
              options={sellerOptions}
              placeholder="Choose an approved brand"
              onChange={(v) => {
                setProductSearch("");
                onChange({ sellerId: v, productIds: [] });
              }}
            />
            {seller && (
              <p className="mt-1 text-xs text-muted-foreground">
                Shop all opens {brandUrl(seller)}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor={`${slide.id}-title`} className={labelClass}>
                Title
              </Label>
              <Input
                id={`${slide.id}-title`}
                className="h-10 rounded-[10px] bg-white"
                placeholder="Winter promo"
                value={fields.title}
                onChange={(e) =>
                  setFields((p) => ({ ...p, title: e.target.value }))
                }
              />
            </div>
            <div>
              <Label htmlFor={`${slide.id}-subtitle`} className={labelClass}>
                Subtitle
              </Label>
              <Input
                id={`${slide.id}-subtitle`}
                className="h-10 rounded-[10px] bg-white"
                placeholder="Up to 30% off"
                value={fields.subtitle}
                onChange={(e) =>
                  setFields((p) => ({ ...p, subtitle: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Label htmlFor={`${slide.id}-url`} className={labelClass}>
                URL
              </Label>
              <Input
                id={`${slide.id}-url`}
                className="h-10 rounded-[10px] bg-white"
                placeholder="https://aariy.com/winter"
                value={fields.url}
                onChange={(e) =>
                  setFields((p) => ({ ...p, url: e.target.value }))
                }
              />
            </div>
            <div>
              <Label htmlFor={`${slide.id}-cta`} className={labelClass}>
                CTA Label
              </Label>
              <Input
                id={`${slide.id}-cta`}
                className="h-10 rounded-[10px] bg-white"
                placeholder="Shop now"
                value={fields.ctaLabel}
                onChange={(e) =>
                  setFields((p) => ({ ...p, ctaLabel: e.target.value }))
                }
              />
            </div>
          </div>
        </div>

        {/* Hero image */}
        <div className="flex flex-col gap-2">
          <span className={labelClass + " mb-0"}>Hero image</span>
          <button
            type="button"
            disabled={uploading}
            className={cn(
              "relative grid h-[120px] w-full cursor-pointer place-items-center overflow-hidden rounded-xl border md:w-[240px]",
              previewImage
                ? "border-input"
                : "border-dashed border-[#D9805B] bg-accent text-[#D9805B]",
            )}
            style={
              previewImage
                ? { background: `center / cover url("${previewImage}")` }
                : undefined
            }
            onClick={() => fileRef.current?.click()}
            aria-label={previewImage ? "Change hero image" : "Upload hero image"}
          >
            {uploading ? (
              <span className="rounded bg-white/90 px-2 py-1 text-xs font-medium text-foreground">
                Uploading...
              </span>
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
            {fields.imageKey
              ? `Key: ${fields.imageKey}`
              : "Wide image, at least 1600×700."}
          </p>
        </div>
      </div>

      {/* Products */}
      {(resolvedBrandId || mergedProducts.length > 0) && (
        <div className="flex flex-col gap-2.5 border-t pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold">
              Products on the slide
            </span>
            <span className="text-xs text-muted-foreground">
              {slide.productIds.length} of {MAX_BANNER_PRODUCTS} picked
            </span>
          </div>

          <div className="relative max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 rounded-[10px] bg-white pl-8 text-xs"
              placeholder="Search brand products..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
            />
          </div>

          {loadingProducts ? (
            <p className="text-[13px] text-muted-foreground">
              Loading products...
            </p>
          ) : mergedProducts.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">
              This brand has no products yet.
            </p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {mergedProducts.map((p: any) => {
                const checked = slide.productIds.includes(p.id);
                const full =
                  !checked && slide.productIds.length >= MAX_BANNER_PRODUCTS;
                return (
                  <li key={p.id}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 py-2 text-sm",
                        checked
                          ? "border-primary bg-accent/50"
                          : "border-input",
                        full && "cursor-not-allowed opacity-50",
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        disabled={full}
                        onCheckedChange={() => toggleProduct(p.id)}
                        className="h-4 w-4 rounded"
                      />
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      <span className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatPKR(getBannerProductPrice(p))}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2 border-t pt-3">
        {initialBanner && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="cursor-pointer rounded-[10px]"
            onClick={onClearEditing}
          >
            Cancel edit
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          disabled={savingBanner || uploading}
          className="cursor-pointer rounded-[10px]"
          onClick={handleSubmitBanner}
        >
          {savingBanner
            ? "Saving..."
            : initialBanner
              ? "Update Banner"
              : "Create Banner"}
        </Button>
      </div>
    </Card>
  );
}

export function HomeBannerTab({ stamp, saving }: HomeBannerTabProps) {
  const [form, setForm] = useState<HomeBanner>(EMPTY_HOME_BANNER);
  const [editingBanner, setEditingBanner] = useState<AdminBannerItem | null>(null);

  const { sellers: storeSellers, fetchSellers } = useSellersStore();
  const {
    banners,
    loadingBanners,
    fetchBanners,
    createBanner,
    updateBanner,
    deleteBanner
  } = useSettingsStore();

  useEffect(() => {
    fetchSellers({ status: "APPROVED", page: 1, limit: 100 });
    fetchBanners({ market: "PK", page: 1, limit: 20 });
  }, [fetchSellers, fetchBanners]);

  const live = useMemo(
    () => resolveBanner(form, storeSellers),
    [form, storeSellers],
  );
  const takenSellerIds = new Set(
    form.slides.map((s) => s.sellerId).filter(Boolean),
  );

  // Banner listing se Edit click karne par uska data slide mein load karein
  const handleEditBanner = (item: AdminBannerItem) => {
    setEditingBanner(item);

    const matchedSeller = storeSellers.find((s) => {
      const bId = brandOf(s)?.id;
      return (
        (item.brandId && (bId === item.brandId || s.id === item.brandId)) ||
        (item.link?.target?.slug &&
          (bId === item.link.target.slug ||
            s.name.toLowerCase() === item.link.target.name?.toLowerCase()))
      );
    });

    const selectedIds = item.productIds?.length
      ? item.productIds
      : (item.products?.map((p) => p.id) ?? []);

    const slideFromBanner: BannerSlide = {
      id: `edit-${item.id}`,
      sellerId: matchedSeller?.id ?? item.brandId ?? "",
      heroImageUrl: resolveMediaSrc(item.image || item.imageKey),
      productIds: selectedIds,
      startsAt: item.startsAt ?? null,
      endsAt: item.endsAt ?? null,
      isActive: item.isActive,
    };

    setForm((prev) => ({
      ...prev,
      slides: [slideFromBanner],
    }));
  };

  const updateSlide = (id: string, patch: Partial<BannerSlide>) =>
    setForm((f) => ({
      ...f,
      slides: f.slides.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));

  const moveSlide = (index: number, dir: -1 | 1) =>
    setForm((f) => {
      const slides = [...f.slides];
      const [s] = slides.splice(index, 1);
      slides.splice(index + dir, 0, s);
      return { ...f, slides };
    });




    const [deletingId, setDeletingId] = useState<string | null>(null);

const handleDeleteBanner = async (item: string) => {
  setDeletingId(item);
  try {
    const res = await deleteBanner(item);
    toast(
      res.success
        ? { title: res.message }
        : {
            variant: "destructive",
            title: "Couldn't delete banner",
            description: res.message,
          },
    );

    if (res.success) {
      if (editingBanner?.id === item) {
        setEditingBanner(null);
        setForm((f) => ({ ...f, slides: [] }));
      }
      fetchBanners({ market: "PK", page: 1, limit: 20 });
    }
  } finally {
    setDeletingId(null);
  }
};
  return (
    <div className="flex flex-col gap-4">
      {/* Live preview */}
      <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold">Home banner</h2>
            <p className="text-[13px] text-muted-foreground">
              Up to {MAX_BANNER_SLIDES} brands rotate at the top of the home
              page. Pick brands yourself; brands running a sale can fill the
              empty spots.
            </p>
          </div>
        </div>
        <ol className="flex flex-wrap gap-2 text-[13px]">
          {live.map((l, i) => (
            <li
              key={l.sellerId}
              className="flex items-center gap-1.5 rounded-full border bg-white px-3 py-1"
            >
              <span className="font-medium">
                {i + 1}. {storeSellers.find((s) => s.id === l.sellerId)?.name}
              </span>
              <StatusBadge tone={l.source === "PICKED" ? "info" : "warning"}>
                {l.source === "PICKED" ? "Picked" : "On sale"}
              </StatusBadge>
            </li>
          ))}
        </ol>
      </Card>

      {/* Banners Listing with full details + Edit */}
      <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold">
              Banners ({banners.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Click Edit on any banner to load its data and update it.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            className="h-9 cursor-pointer rounded-[10px]"
            onClick={() => {
              setEditingBanner(null);
              setForm((f) => ({ ...f, slides: [newSlide()] }));
            }}
          >
            <Plus /> New banner
          </Button>
        </div>

        {loadingBanners ? (
          <p className="text-[13px] text-muted-foreground">Loading banners...</p>
        ) : banners.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">
            No banners found.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {banners.map((item) => {
              const thumb = resolveMediaSrc(item.image || item.imageKey);
              const linkUrl = item.link?.url || item.link?.path || "—";
              const productNames =
                item.products?.map((p) => p.name).filter(Boolean) ?? [];
              const isEditing = editingBanner?.id === item.id;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex flex-col justify-between gap-3 rounded-xl border p-3.5",
                    isEditing
                      ? "border-primary bg-accent/40"
                      : "border-input bg-white",
                  )}
                >
                  <div className="flex items-start gap-3">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        className="h-16 w-24 shrink-0 rounded-lg border object-cover"
                      />
                    ) : (
                      <div className="grid h-16 w-24 shrink-0 place-items-center rounded-lg border bg-muted text-[11px] text-muted-foreground">
                        No image
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold">
                          {item.title}
                        </span>
                        <StatusBadge tone="info">{item.bannerType}</StatusBadge>
                        <StatusBadge
                          tone={
                            item.live || item.isActive ? "success" : "warning"
                          }
                        >
                          {item.live || item.isActive ? "Live" : "Inactive"}
                        </StatusBadge>
                      </div>

                      {item.subtitle && (
                        <p className="truncate text-xs text-muted-foreground">
                          {item.subtitle}
                        </p>
                      )}

                      <p className="truncate text-xs text-muted-foreground">
                        Link: {linkUrl}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        CTA: {item.ctaLabel || "—"} · Order:{" "}
                        {item.sortOrder ?? 0}
                      </p>

                      <p className="truncate text-xs text-muted-foreground">
                        Products ({productNames.length}):{" "}
                        {productNames.length
                          ? productNames.join(", ")
                          : "None"}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end border-t pt-2.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={isEditing ? "secondary" : "outline"}
                      className="cursor-pointer rounded-[10px]"
                      onClick={() => handleEditBanner(item)}
                    >
                      {isEditing ? "Editing..." : "Edit"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Picked slides */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">
          Slide Editor ({form.slides.length}/{MAX_BANNER_SLIDES})
        </h2>
        <Button
          variant="secondary"
          className="min-h-11 cursor-pointer rounded-[10px]"
          disabled={form.slides.length >= MAX_BANNER_SLIDES}
          onClick={() => {
            setEditingBanner(null);
            setForm((f) => ({ ...f, slides: [...f.slides, newSlide()] }));
          }}
        >
          <Plus /> Add brand
        </Button>
      </div>

      {form.slides.length === 0 ? (
        <Card className="rounded-2xl p-6 text-center text-sm text-muted-foreground shadow-none">
          Click <strong>Edit</strong> on a banner above or click{" "}
          <strong>Add brand</strong> to create a new banner.
        </Card>
      ) : (
        form.slides.map((slide, i) => (
          <SlideEditor
            key={slide.id}
            slide={slide}
            index={i}
            count={form.slides.length}
            sellers={storeSellers}
            takenSellerIds={takenSellerIds}
            savingBanner={saving}
            initialBanner={i === 0 ? editingBanner : null}
            onChange={(patch) => updateSlide(slide.id, patch)}
            onMove={(dir) => moveSlide(i, dir)}
            onRemove={() => handleDeleteBanner(slide.id)}
            onCreateBanner={async (dto) => {
              const res = await createBanner(dto);
              if (res.success) {
                fetchBanners({ market: "PK", page: 1, limit: 20 });
              }
              return res;
            }}
            onUpdateBanner={async (id, dto) => {
              const res = await updateBanner(id, dto);
              if (res.success) {
                fetchBanners({ market: "PK", page: 1, limit: 20 });
              }
              return res;
            }}
            onClearEditing={() => {
              setEditingBanner(null);
              setForm((f) => ({ ...f, slides: [] }));
            }}
          />
        ))
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground">
          Last edited by {stamp?.updatedBy ?? "—"},{" "}
          {formatStamp(stamp?.updatedAt)}. Every change is logged.
        </p>
      </div>
    </div>
  );
}