"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import { downloadCsv, formatPKR } from "@/lib/format";
import { useDashboardStore } from "../dashboard.store";
import {
  STAT_CARDS,

} from "../dashboard.helpers";

export default function DashboardPage() {
  const { data, loading, error, fetchDashboard } = useDashboardStore();

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleExport = () => {

 
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <Button
          variant="secondary"
          className="min-h-11 cursor-pointer rounded-[10px]"
          onClick={handleExport}
          disabled={!data}
        >
          <Download /> Export report
        </Button>
      </div>

      {error && (
        <Card className="border-destructive/30 p-4 text-sm text-destructive shadow-none">
          {error}
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAT_CARDS.map((stat) => {
          const value = 5;
          const card = (
            <Card className="h-full rounded-2xl p-[18px] shadow-none">
              <div className="text-[13px] text-muted-foreground">{stat.label}</div>
              {loading || !data ? (
                <Skeleton className="mt-2 h-8 w-16" />
              ) : value == null ? (
                <>
                  <div className="text-[28px] font-semibold text-muted-foreground">—</div>
                  <p className="text-xs text-muted-foreground">Refunds page not built yet</p>
                </>
              ) : (
                <div className="text-[28px] font-semibold">{value}</div>
              )}
            </Card>
          );
          return stat.href ? (
            <Link key={stat.key} href={stat.href} className="rounded-2xl hover:ring-1 hover:ring-primary/30">
              {card}
            </Link>
          ) : (
            <div key={stat.key}>{card}</div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Recent orders */}
      

        {/* Needs attention */}
        <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
          <h2 className="text-[15px] font-semibold">Needs attention</h2>
          {loading || !data
            ? Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))
            : data.attention.map((item) => {
                const row = (
                  <div className="flex items-center justify-between gap-3 rounded-lg py-1 text-sm">
                    <span>{item.label}</span>
                    <StatusBadge tone={item.tone}>{item.value}</StatusBadge>
                  </div>
                );
                return item.href ? (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="hover:text-primary"
                  >
                    {row}
                  </Link>
                ) : (
                  <div key={item.key}>{row}</div>
                );
              })}
        </Card>
      </div>
    </div>
  );
}
