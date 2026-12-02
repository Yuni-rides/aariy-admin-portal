"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/Select";
import { cn } from "@/lib/utils";
import { ds, selectClass } from "@/features/products/components/ProductFormParts";
import { useCollectionsStore } from "../collections.store";
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  NAME_MIN,
  REJECT_REASON_MAX,
  REJECT_REASON_MIN,
  SLUG_PATTERN,
  collectionSlug,
} from "../collections.helpers";
import { ApproveRequestDto, Collection, CollectionRequest } from "../collections.types";

function DialogShell({
  title,
  titleId,
  onClose,
  onSubmit,
  children,
}: {
  title: string;
  titleId: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
}) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="flex max-h-[90vh] flex-col gap-4 overflow-y-auto rounded-[14px] bg-white p-6 text-[#1F1A17]"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={titleId} className="m-0 text-lg font-bold">
          {title}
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
      {children}
    </form>
  );
}

type Mode = "NEW" | "EXISTING";

/** Approve: make a new collection from the request, or put the products in an existing one. */
export function ApproveRequestDialog({
  request,
  saving,
  onClose,
  onApprove,
}: {
  request: CollectionRequest | null;
  saving: boolean;
  onClose: () => void;
  /** Return an error message to show, or null when done. */
  onApprove: (dto: ApproveRequestDto) => Promise<string | null>;
}) {
  const fetchCollectionOptions = useCollectionsStore((s) => s.fetchCollectionOptions);
  const [mode, setMode] = useState<Mode>("NEW");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [collectionId, setCollectionId] = useState("");
  const [options, setOptions] = useState<Collection[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!request) return;
    setMode("NEW");
    setName(request.name);
    setSlug("");
    setDescription(request.description ?? "");
    setIsActive(true);
    setCollectionId("");
    setError("");
    // Only the vendor's market can be used.
    fetchCollectionOptions(request.market).then(setOptions);
  }, [request, fetchCollectionOptions]);

  if (!request) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    let dto: ApproveRequestDto;
    if (mode === "EXISTING") {
      if (!collectionId) return setError("Choose a collection");
      dto = { collectionId };
    } else {
      const n = name.trim();
      if (n.length < NAME_MIN || n.length > NAME_MAX) return setError(`Name must be ${NAME_MIN} to ${NAME_MAX} characters`);
      if (slug.trim() && !SLUG_PATTERN.test(slug.trim()))
        return setError("Slug can use lowercase letters, numbers and single hyphens only");
      dto = { name: n, isActive };
      if (slug.trim()) dto.slug = slug.trim();
      if (description.trim()) dto.description = description.trim();
    }
    const err = await onApprove(dto);
    if (err) setError(err);
  };

  const products = `${request.productCount} product${request.productCount === 1 ? "" : "s"}`;

  return (
    <Modal open={!!request} onClose={onClose} className="h-auto max-w-[520px]">
      <DialogShell title="Approve request" titleId="approve-title" onClose={onClose} onSubmit={submit}>
        <p className="m-0 text-sm text-[#6B5E57]">
          <span className="font-semibold text-[#1F1A17]">{request.name}</span> from {request.seller.name}
        </p>

        <div role="radiogroup" aria-label="How to approve" className="flex flex-col gap-2">
          {(
            [
              ["NEW", "Make a new collection"],
              ["EXISTING", "Add to an existing collection"],
            ] as [Mode, string][]
          ).map(([value, label]) => (
            <label
              key={value}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-sm",
                mode === value ? "border-[#A9461F] bg-[#FFF8F4]" : "border-[#DCCFC6]",
              )}
            >
              <input
                type="radio"
                name="approve-mode"
                className="h-4 w-4 accent-[#A9461F]"
                checked={mode === value}
                onChange={() => {
                  setMode(value);
                  setError("");
                }}
              />
              {label}
            </label>
          ))}
        </div>

        {mode === "NEW" ? (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="approve-name" className={ds.label}>
                Name <span className="text-xs font-normal text-[#6B5E57]">(from the request, you can change it)</span>
              </label>
              <input
                id="approve-name"
                className={ds.input}
                maxLength={NAME_MAX}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="approve-slug" className={ds.label}>
                Slug <span className="text-xs font-normal text-[#6B5E57]">(optional)</span>
              </label>
              <input
                id="approve-slug"
                className={ds.input}
                placeholder={collectionSlug(name)}
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value.toLowerCase());
                  setError("");
                }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="approve-desc" className={ds.label}>
                Description <span className="text-xs font-normal text-[#6B5E57]">(optional)</span>
              </label>
              <textarea
                id="approve-desc"
                className={cn(ds.textarea, "min-h-20")}
                maxLength={DESCRIPTION_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#A9461F]"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active (shows on the storefront)
            </label>
            <p className={ds.hint}>Image and SEO can be added later from Edit on the Collections page.</p>
          </>
        ) : (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="approve-collection" className={ds.label}>
              Collection{request.market ? ` (${request.market} market)` : ""}
            </label>
            <Select
              value={collectionId}
              onValueChange={(v) => {
                setCollectionId(v);
                setError("");
              }}
            >
              <SelectTrigger id="approve-collection" className={selectClass}>
                <SelectValue placeholder={options.length ? "Choose a collection" : "No collections in this market"} />
              </SelectTrigger>
              <SelectContent>
                {options.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                    {c.isActive ? "" : " (hidden)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <p className="m-0 rounded-lg bg-[#FBF8F6] px-3 py-2 text-sm text-[#3A302B]">
          The vendor&apos;s {products} go into this collection and the vendor is emailed.
        </p>

        {error && (
          <p role="alert" className="m-0 rounded-lg bg-[#FDE5E5] px-3 py-2 text-sm text-[#A12A2A]">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2.5 border-t border-[#EADFD8] pt-4">
          <button type="button" className={cn(ds.btn, ds.ghost)} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={cn(ds.btn, ds.primary)}>
            {saving ? "Approving..." : "Approve"}
          </button>
        </div>
      </DialogShell>
    </Modal>
  );
}

/** Reject: reason is required (5 to 1000) and is emailed to the vendor. */
export function RejectRequestDialog({
  request,
  saving,
  onClose,
  onReject,
}: {
  request: CollectionRequest | null;
  saving: boolean;
  onClose: () => void;
  onReject: (reason: string) => Promise<string | null>;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setReason("");
    setError("");
  }, [request]);

  if (!request) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = reason.trim();
    if (r.length < REJECT_REASON_MIN) return setError(`Write at least ${REJECT_REASON_MIN} characters`);
    const err = await onReject(r);
    if (err) setError(err);
  };

  return (
    <Modal open={!!request} onClose={onClose} className="h-auto max-w-[480px]">
      <DialogShell title="Reject request" titleId="reject-title" onClose={onClose} onSubmit={submit}>
        <p className="m-0 text-sm text-[#6B5E57]">
          <span className="font-semibold text-[#1F1A17]">{request.name}</span> from {request.seller.name}
        </p>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reject-reason" className={ds.label}>
            Reason
            <span className="ml-auto text-xs font-normal text-[#6B5E57]">
              {reason.length}/{REJECT_REASON_MAX}
            </span>
          </label>
          <textarea
            id="reject-reason"
            autoFocus
            className={ds.textarea}
            maxLength={REJECT_REASON_MAX}
            placeholder={'e.g. "Bridal" already exists, please add your products to it.'}
            value={reason}
            aria-invalid={!!error}
            onChange={(e) => {
              setReason(e.target.value);
              setError("");
            }}
          />
          {error ? (
            <p className={ds.error}>{error}</p>
          ) : (
            <p className={ds.hint}>Emailed to the vendor and shown in their &ldquo;My requests&rdquo; tab.</p>
          )}
        </div>
        <div className="flex justify-end gap-2.5 border-t border-[#EADFD8] pt-4">
          <button type="button" className={cn(ds.btn, ds.ghost)} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={cn(ds.btn, "border border-[#B3261E] bg-[#B3261E] text-white hover:bg-[#93201A]")}>
            {saving ? "Rejecting..." : "Reject"}
          </button>
        </div>
      </DialogShell>
    </Modal>
  );
}
