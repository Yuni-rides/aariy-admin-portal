"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { toast } from "@/hooks/useToast";
import { toMediaUrl } from "@/lib/format";
import { apiErrorMessage } from "@/shared/helpers/apiError";
import { useAccess } from "@/features/auth/useAccess";
import { SellerPayouts } from "@/features/payouts/components/SellerPayouts";
import { brandUrl } from "@/features/settings/settings.helpers";
import { useSellersStore } from "../sellers.store";
import { sellersApi } from "../seller.api";
import {
  getDocumentLabel,
  kybDocumentStatusLabelMap,
  kybDocumentStatusToneMap,
  sellerStatusLabelMap,
  sellerStatusToneMap,
  sellerTierLabelMap,
} from "../sellers.helpers";
import { env } from "@/core/env/env";
import type { VerificationStatus } from "../sellers.types";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function SellerDetailPage({ sellerId }: { sellerId: string }) {
  const { selectedSeller: seller, fetchSellerById, loading } = useSellersStore();
  const can = useAccess();
  const canVerify = can("sellers.approve") || can("sellers.edit");
  const [verifying, setVerifying] = useState<"NTN" | "BANK" | null>(null);
  const [verifySaving, setVerifySaving] = useState(false);

  useEffect(() => {
    fetchSellerById(sellerId);
  }, [sellerId, fetchSellerById]);

  if (!seller) {
    return (
      <Card className="rounded-2xl p-8 text-center text-sm text-muted-foreground shadow-none">
        {loading ? "Loading..." : "Seller not found."}{" "}
        <Link href="/sellers" className="text-primary hover:underline">
          Back to sellers
        </Link>
      </Card>
    );
  }

  const bank = seller.bankAccount;
  const titleMismatch =
    bank &&
    seller.legalName &&
    !seller.legalName.startsWith("[") &&
    bank.accountTitle.trim().toLowerCase() !==
      seller.legalName.trim().toLowerCase();
  const verify = async () => {
    setVerifySaving(true);
    try {
      if (verifying === "NTN" && seller.ntn) await sellersApi.verifyNtn(seller.ntn.id);
      if (verifying === "BANK" && bank) await sellersApi.verifyBank(bank.id);
      toast({ title: verifying === "NTN" ? "NTN verified" : "Bank account verified" });
      await fetchSellerById(sellerId);
    } catch (err) {
      toast({ variant: "destructive", title: "Not verified", description: apiErrorMessage(err) });
    } finally {
      setVerifySaving(false);
      setVerifying(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-4">
          {seller.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
        <img
    src={toMediaUrl(process.env.NEXT_PUBLIC_MEDIA_BASE_URL, seller.logoUrl)}
    alt={seller.name ? `${seller.name} logo` : "Seller logo"}
    className="h-14 w-14 rounded-2xl border object-cover"
  />
          ) : (
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-accent text-xl font-semibold text-primary">
              {seller.name.slice(0, 1)}
            </span>
          )}
          <div>
            <Link
              href="/sellers"
              className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Sellers
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold">{seller.name}</h1>
              <StatusBadge tone={sellerStatusToneMap[seller.status]}>
                {sellerStatusLabelMap[seller.status]}
              </StatusBadge>
              <StatusBadge tone="neutral">
                {sellerTierLabelMap[seller.tier]}
              </StatusBadge>
            </div>
            <p className="text-[13px] text-muted-foreground">
              {seller.legalName} · joined {formatDate(seller.createdAt)} ·{" "}
              <Link
                href={`/products?seller=${seller.id}`}
                className="text-primary hover:underline"
              >
                {seller.productCount} products
              </Link>
            </p>
          </div>
        </div>
        {seller.status === "APPROVED" && (
          <Button
            asChild
            variant="secondary"
            className="min-h-11 cursor-pointer rounded-[10px]"
          >
            <a
              href={`https://www.aariee.com${brandUrl(seller)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink /> Storefront page
            </a>
          </Button>
        )}
      </div>
<div className="w-full ">
  {Array.isArray(seller.brands) && seller.brands[0]?.bannerUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={toMediaUrl(
        process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "",
        seller.brands[0].bannerUrl,
      )}
      alt={seller.name ? `${seller.name} banner` : "Seller banner"}
      className="h-40 w-full rounded-2xl border object-cover sm:h-48"
    />
  ) : null}
</div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          {can("payouts.view") && (
            <SellerPayouts
              sellerId={sellerId}
              canRecord={can("payouts.create")}
              refreshKey={`${seller.ntn?.status}-${bank?.id}-${bank?.status}`}
            />
          )}
        </div>

        <div className="flex flex-col gap-4">
          {/* Contact & identity */}
          <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
            <h2 className="text-[15px] font-semibold">
              Contact &amp; identity
            </h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="min-w-0">
             {seller.contactEmail || "—"}
              </dd>
              <dt className="text-muted-foreground">Phone</dt>
              <dd className="min-w-0">
             {seller.contactPhone || "—"}
              </dd>
              <dt className="text-muted-foreground">CNIC / SSN</dt>
              <dd className="min-w-0">
             {seller.idNumber || "—"}
              </dd>
              <dt className="text-muted-foreground">NTN</dt>
              <dd className="min-w-0">
             {seller.ntnNumber || "—"}{" "}
                {seller.ntn && (
                  <VerificationState status={seller.ntn.status} onVerify={canVerify ? () => setVerifying("NTN") : undefined} />
                )}
              </dd>
              <dt className="text-muted-foreground">Address</dt>
              <dd>{seller.businessAddress || "—"}</dd>
            </dl>
          </Card>

          {/* Bank account */}
          <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
            <h2 className="text-[15px] font-semibold">
              Bank account for payouts
            </h2>
            {bank ? (
              <>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
                  <dt className="text-muted-foreground">Bank</dt>
                  <dd>{bank.bankName}</dd>
                  <dt className="text-muted-foreground">Account title</dt>
                  <dd>{bank.accountTitle}</dd>
                  <dt className="text-muted-foreground">Account</dt>
                  <dd className="tabular-nums">•••• {bank.last4}</dd>
                  <dt className="text-muted-foreground">Check</dt>
                  <dd>
                    <VerificationState status={bank.status} onVerify={canVerify ? () => setVerifying("BANK") : undefined} />
                  </dd>
                </dl>
                {titleMismatch && (
                  <p className="flex items-start gap-2 rounded-lg bg-[#FFF3D6] p-2.5 text-xs text-[#8A5A00]">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Account title doesn&apos;t match the legal name. Check the
                    bank proof before transferring.
                  </p>
                )}
              </>
            ) : (
              <p className="flex items-start gap-2 text-[13px] text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                No bank account on file. Ask the seller to add one in the seller
                portal; payouts are blocked until then.
              </p>
            )}
          </Card>

          {/* Documents */}
          <Card className="flex flex-col gap-2 rounded-2xl p-[18px] shadow-none">
            <h2 className="text-[15px] font-semibold">KYB documents</h2>
            {seller.documents.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">
                No documents uploaded yet.
              </p>
            ) : (
              seller.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-2 text-[13px]"
                >
                  <span className="min-w-0 truncate">
                    {getDocumentLabel(doc)}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <StatusBadge tone={kybDocumentStatusToneMap[doc.status]}>
                      {kybDocumentStatusLabelMap[doc.status]}
                    </StatusBadge>
                    {doc.url && (
                      <a
href={toMediaUrl(env.NEXT_PUBLIC_MEDIA_BASE_URL, doc.url)}                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        View
                      </a>

                    )}
                  </span>

                  
                </div>
              ))
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={!!verifying}
        title={verifying === "NTN" ? "Mark this NTN as verified?" : "Mark this bank account as verified?"}
        description={
          verifying === "NTN"
            ? `NTN ending ${seller.ntn?.last4}. Check it against the tax certificate first.`
            : `${bank?.bankName}, ${bank?.accountTitle}, ending ${bank?.last4}. Check it against the bank proof first; payouts go to this account.`
        }
        confirmLabel={verifySaving ? "Saving..." : "Mark verified"}
        loading={verifySaving}
        onClose={() => setVerifying(null)}
        onConfirm={verify}
      />
    </div>
  );
}

const verificationMap: Record<VerificationStatus, { label: string; tone: StatusTone }> = {
  PENDING: { label: "Not verified", tone: "warning" },
  VERIFIED: { label: "Verified", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
  SUPERSEDED: { label: "Replaced", tone: "neutral" },
};

function VerificationState({ status, onVerify }: { status: VerificationStatus; onVerify?: () => void }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <StatusBadge tone={verificationMap[status].tone}>{verificationMap[status].label}</StatusBadge>
      {status === "PENDING" && onVerify && (
        <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-primary hover:underline" onClick={onVerify}>
          Verify
        </button>
      )}
    </span>
  );
}
