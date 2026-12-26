"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { downloadCsv } from "@/lib/format";
import { useAccess } from "@/features/auth/useAccess";
import { ATTENTION_ITEMS, STAT_CARDS } from "../dashboard.helpers";
import { useDashboardStore } from "../dashboard.store";
import type { DashboardItem } from "../dashboard.types";

export default function DashboardPage() {
  const { data, error, fetchDashboard } = useDashboardStore();
  const can = useAccess();

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const linkOf = (item: DashboardItem) => (item.href && item.access && can(item.access) ? item.href : null);

  const handleExport = () => {
    if (!data) return;
    downloadCsv(
      `aariy-dashboard-${new Date().toLocaleDateString("en-CA")}.csv`,
      ["Item", "Count"],
      [...STAT_CARDS, ...ATTENTION_ITEMS].map((i) => [i.label, data[i.key]]),
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        {can("dashboard.export") && (
          <Button
            variant="secondary"
            className="min-h-11 cursor-pointer rounded-[10px]"
            onClick={handleExport}
            disabled={!data}
          >
            <Download /> Export report
          </Button>
        )}
      </div>

      {error && (
        <Card className="border-destructive/30 p-4 text-sm text-destructive shadow-none">
          {error}
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAT_CARDS.map((stat) => {
          const href = linkOf(stat);
          const card = (
            <Card className="h-full rounded-2xl p-[18px] shadow-none">
              <div className="text-[13px] text-muted-foreground">{stat.label}</div>
              {data ? (
                <div className="text-[28px] font-semibold">{data[stat.key]}</div>
              ) : error ? (
                <div className="text-[28px] font-semibold text-muted-foreground">—</div>
              ) : (
                <Skeleton className="mt-2 h-8 w-16" />
              )}
            </Card>
          );
          return href ? (
            <Link key={stat.key} href={href} className="rounded-2xl hover:ring-1 hover:ring-primary/30">
              {card}
            </Link>
          ) : (
            <div key={stat.key}>{card}</div>
          );
        })}
      </div>

      <Card className="flex max-w-xl flex-col gap-3 rounded-2xl p-[18px] shadow-none">
        <h2 className="text-[15px] font-semibold">Needs attention</h2>
        {!data
          ? !error && ATTENTION_ITEMS.map((i) => <Skeleton key={i.key} className="h-6 w-full" />)
          : ATTENTION_ITEMS.map((item) => {
              const href = linkOf(item);
              const row = (
                <div className="flex items-center justify-between gap-3 rounded-lg py-1 text-sm">
                  <span>{item.label}</span>
                  <StatusBadge tone={data[item.key] ? "warning" : "neutral"}>{data[item.key]}</StatusBadge>
                </div>
              );
              return href ? (
                <Link key={item.key} href={href} className="hover:text-primary">
                  {row}
                </Link>
              ) : (
                <div key={item.key}>{row}</div>
              );
            })}
      </Card>
    </div>
  );
}
