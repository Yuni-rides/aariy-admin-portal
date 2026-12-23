"use client";

import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/utils";
import { Plan, VendorPlan } from "../plans.types";
import {
  currentPlanId,
  daysLeftText,
  formatPkr,
  paymentMethodLabelMap,
  PORTAL_MODULES,
  vendorPlanStatus,
  vendorPlanStatusMap,
} from "../plans.helpers";
import { formatDay } from "../tiers.helpers";

type VendorPlanDialogProps = {
  /** Null = closed. */
  vendor: VendorPlan | null;
  plans: Plan[];
  canManage: boolean;
  onClose: () => void;
  onChangePlan: (vendor: VendorPlan) => void;
};

/** One vendor: what they can open today, what Aariy does, and every recorded payment. */
export function VendorPlanDialog({ vendor, plans, canManage, onClose, onChangePlan }: VendorPlanDialogProps) {
  if (!vendor) return null;
  const plan = plans.find((p) => p.id === vendor.planId);
  const access = plans.find((p) => p.id === currentPlanId(vendor))?.access ?? [];
  const status = vendorPlanStatus(vendor);
  const badge = vendorPlanStatusMap[status];

  return (
    <Modal open onClose={onClose} className="h-auto max-w-lg">
      <div className="flex max-h-[78vh] flex-col gap-5 overflow-y-auto rounded-2xl bg-white p-6 shadow-lg">
        <div className="relative pr-10">
          <button
            type="button"
            aria-label="Close"
            className="absolute -right-2 -top-2 grid h-10 w-10 cursor-pointer place-items-center rounded-[10px] text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{vendor.vendorName}</h2>
            <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
          </div>
          <p className="text-sm text-muted-foreground">
            {plan?.name} plan
            {vendor.periodEnd && ` · until ${formatDay(vendor.periodEnd)} · ${daysLeftText(vendor.periodEnd)}`}
          </p>
        </div>

        {status === "EXPIRED" && (
          <p role="status" className="rounded-[10px] bg-[#FDE5E5] px-4 py-3 text-sm text-[#A12A2A]">
            The paid month is over, so this vendor has Free access and Aariy&apos;s work is paused. The store stays live.
          </p>
        )}

        <section>
          <h3 className="mb-2 text-[15px] font-semibold">Can open today</h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {PORTAL_MODULES.map((m) => {
              const on = access.includes(m.key);
              return (
                <li key={m.key} className={cn("flex items-center gap-2", !on && "text-muted-foreground")}>
                  {on ? (
                    <Check className="h-4 w-4 shrink-0 text-[#1D6B3A]" aria-hidden />
                  ) : (
                    <X className="h-4 w-4 shrink-0 text-[#A12A2A]" aria-hidden />
                  )}
                  {m.name}
                  {!on && <span className="sr-only">: no access</span>}
                </li>
              );
            })}
          </ul>
        </section>

        {!!plan?.services.length && (
          <section>
            <h3 className="mb-1 text-[15px] font-semibold">
              Aariy team does{status === "EXPIRED" && " (paused)"}
            </h3>
            <p className={cn("text-sm", status === "EXPIRED" && "text-muted-foreground")}>{plan.services.join(", ")}</p>
          </section>
        )}

        <section>
          <h3 className="mb-1 text-[15px] font-semibold">Payments</h3>
          {vendor.payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payments yet.</p>
          ) : (
            <ul className="text-sm">
              {vendor.payments.map((p) => (
                <li key={p.id} className="flex items-start justify-between gap-3 border-b py-2.5 last:border-0">
                  <div>
                    <p>
                      {plans.find((x) => x.id === p.planId)?.name}, {formatDay(p.periodStart)} to {formatDay(p.periodEnd)}
                    </p>
                    <p className="text-[13px] text-muted-foreground">
                      Paid {formatDay(p.paidOn)} · {paymentMethodLabelMap[p.method]}
                      {p.reference && ` · ${p.reference}`}
                    </p>
                  </div>
                  <span className="whitespace-nowrap font-medium tabular-nums">{formatPkr(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {canManage && (
          <Button
            className="min-h-11 cursor-pointer rounded-[10px] sm:self-end"
            onClick={() => onChangePlan(vendor)}
          >
            {status === "EXPIRED" || status === "EXPIRING" ? "Record payment" : "Change plan"}
          </Button>
        )}
      </div>
    </Modal>
  );
}
