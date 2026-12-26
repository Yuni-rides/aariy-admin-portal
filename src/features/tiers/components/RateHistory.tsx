"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ruleStatusMap } from "../tiers.helpers";
import { useTiersStore } from "../tiers.store";

const PREVIEW = 5;

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });

/** Every rate anyone asked for, newest first, with what became of it. */
export function RateHistory() {
  const changes = useTiersStore((s) => s.changes);
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? changes : changes.slice(0, PREVIEW);

  return (
    <Card className="rounded-2xl p-5 shadow-none">
      <h2 className="mb-1 text-[15px] font-semibold">Change history</h2>
      {changes.length === 0 && <p className="py-4 text-sm text-muted-foreground">No changes yet.</p>}
      <ul className="text-sm">
        {shown.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t py-2.5 first:border-0">
            <span className="flex flex-wrap items-center gap-2">
              {c.text}
              {c.status !== "APPROVED" && (
                <StatusBadge tone={ruleStatusMap[c.status].tone}>{ruleStatusMap[c.status].label}</StatusBadge>
              )}
            </span>
            <span className="text-[13px] text-muted-foreground">
              {c.by}, {formatWhen(c.at)}
            </span>
          </li>
        ))}
      </ul>
      {changes.length > PREVIEW && (
        <button
          type="button"
          className="mt-1 min-h-10 cursor-pointer text-sm font-medium text-primary hover:underline"
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll ? "Show less" : `Show all ${changes.length}`}
        </button>
      )}
    </Card>
  );
}
