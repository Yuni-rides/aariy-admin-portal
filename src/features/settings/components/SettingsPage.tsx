"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import { useSettingsStore } from "../settings.store";
import { SettingsTab } from "../settings.types";
import { SETTINGS_TABS } from "../settings.helpers";
import { HomeBannerTab } from "../banner/components/HomeBannerTab";
import { FooterTab } from "./FooterTab";
import { PagesTab } from "./PagesTab";
import { PoliciesForm } from "./PoliciesForm";
import { StoreInfoForm } from "./StoreInfoForm";

type Result = { success: boolean; message: string };

export default function SettingsPage() {
  const {
    loading,
    siteSettingsLoading,
    saving,
    error,
    siteSettingsError,
    storeInfo,
    policies,
    stamps,
    pages,
    pagesLoaded,
    pagesError,
    fetchPages,
    fetchSettings,
    fetchSiteSettings,
    updateSiteSettings,
    savePolicies,
    savePage,
    unpublishPage,
    deletePage,
  } = useSettingsStore();

  const [tab, setTab] = useState<SettingsTab>("PAGES");

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (tab === "STORE_INFO" || tab === "FOOTER") fetchSiteSettings();
    if (tab === "PAGES" || tab === "FOOTER") fetchPages();
  }, [tab, fetchSiteSettings, fetchPages]);

  const notify = <T extends Result>(res: T) => {
    toast(
      res.success
        ? { title: res.message }
        : { variant: "destructive", title: "Couldn't save", description: res.message },
    );
    return res;
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-[13px] text-muted-foreground">Website info, pages and footer</p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Settings sections">
        {SETTINGS_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              "min-h-11 cursor-pointer rounded-[10px] border px-3.5 text-sm font-medium",
              tab === t.value
                ? "border-foreground bg-foreground text-white"
                : "border-input bg-white hover:bg-muted",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "STORE_INFO" || tab === "FOOTER" ? (
        siteSettingsError ? (
          <Card className="border-destructive/30 p-4 text-sm text-destructive shadow-none">
            {siteSettingsError}
          </Card>
        ) : siteSettingsLoading || !storeInfo ? (
          <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </Card>
        ) : tab === "FOOTER" ? (
          <FooterTab
            footer={storeInfo.footer}
            pages={pages}
            saving={saving}
            onSave={async (footer) => notify(await updateSiteSettings(footer))}
          />
        ) : (
          <StoreInfoForm
            storeInfo={storeInfo}
            stamp={stamps?.storeInfo}
            saving={saving}
            onSave={async (info) => notify(await updateSiteSettings(info))}
          />
        )
      ) : tab === "PAGES" ? (
        pagesError ? (
          <Card className="border-destructive/30 p-4 text-sm text-destructive shadow-none">{pagesError}</Card>
        ) : !pagesLoaded ? (
          <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </Card>
        ) : (
          <PagesTab
            pages={pages}
            saving={saving}
            onSave={async (dto, publish, id) => notify(await savePage(dto, publish, id))}
            onUnpublish={async (id) => notify(await unpublishPage(id))}
            onDelete={async (id) => notify(await deletePage(id))}
          />
        )
      ) : error ? (
        <Card className="border-destructive/30 p-4 text-sm text-destructive shadow-none">
          {error}
        </Card>
      ) : loading || !policies ? (
        <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </Card>
      ) : tab === "POLICIES" ? (
        <PoliciesForm
          policies={policies}
          stamp={stamps?.policies}
          saving={saving}
          onSave={async (p) => notify(await savePolicies(p))}
        />
      ) : (
        <HomeBannerTab stamp={stamps?.homeBanner} saving={saving} />
      )}
    </div>
  );
}
