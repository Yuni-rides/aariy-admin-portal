"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAccess } from "@/features/auth/useAccess";
import { usePayoutsStore } from "../payouts.store";
import { StatementsTab } from "./StatementsTab";
import { VendorsToPayTab } from "./VendorsToPayTab";

type View = "VENDORS" | "STATEMENTS";

const TABS: [View, string][] = [
  ["VENDORS", "Vendors to pay"],
  ["STATEMENTS", "Monthly statements"],
];

export default function PayoutsPage() {
  const canCreate = useAccess()("payouts.create");
  const [view, setView] = useState<View>("VENDORS");
  const owedCount = usePayoutsStore((s) => s.owedCount);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">Payouts</h1>
        <p className="text-[13px] text-muted-foreground">
          What Aariy owes each vendor, the bank transfers made, and their monthly statements.
        </p>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-[#EADFD8]" role="tablist" aria-label="Payout sections">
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
            {value === "VENDORS" && owedCount > 0 && (
              <span className="rounded-full bg-[#A9461F] px-2 py-0.5 text-xs text-white" title={`${owedCount} with money owed`}>
                {owedCount}
              </span>
            )}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="flex flex-col gap-5">
        {view === "VENDORS" ? <VendorsToPayTab canRecord={canCreate} /> : <StatementsTab canManage={canCreate} />}
      </div>
    </div>
  );
}
