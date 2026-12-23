"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAccess } from "@/features/auth/useAccess";
import { vendorPlanStatus } from "../plans.helpers";
import { usePlansStore } from "../plans.store";
import { CommissionTaxTab } from "./CommissionTaxTab";
import { PlansTab } from "./PlansTab";
import { VendorPlansTab } from "./VendorPlansTab";

type View = "PLANS" | "VENDORS" | "COMMISSION";

const TABS: [View, string][] = [
  ["PLANS", "Plans"],
  ["VENDORS", "Vendors"],
  ["COMMISSION", "Commission and tax"],
];

export default function TiersPage() {
  const can = useAccess();
  // TODO(api): confirm this key with backend.
  const canManage = can("tiers.manage");
  const [view, setView] = useState<View>("PLANS");
  const dueCount = usePlansStore((s) => s.vendorPlans.filter((v) => vendorPlanStatus(v) === "EXPIRED").length);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">Tier Management</h1>
        <p className="text-[13px] text-muted-foreground">
          Vendor plans, commission and sales tax.
        </p>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-[#EADFD8]" role="tablist" aria-label="Tier sections">
        {TABS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={view === value}
            onClick={() => setView(value)}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap border-0 border-b-2 bg-transparent px-4 text-sm font-semibold",
              view === value
                ? "border-[#A9461F] text-[#1F1A17]"
                : "border-transparent text-[#6B5E57] hover:text-[#1F1A17]",
            )}
          >
            {label}
            {value === "VENDORS" && dueCount > 0 && (
              <span className="rounded-full bg-[#A9461F] px-2 py-0.5 text-xs text-white" title={`${dueCount} with payment due`}>
                {dueCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {view === "PLANS" && (
        <div role="tabpanel">
          <PlansTab canManage={canManage} />
        </div>
      )}
      {view === "VENDORS" && (
        <div role="tabpanel" className="flex flex-col gap-5">
          <VendorPlansTab canManage={canManage} />
        </div>
      )}
      {view === "COMMISSION" && (
        <div role="tabpanel">
          <CommissionTaxTab canManage={canManage} />
        </div>
      )}
    </div>
  );
}
