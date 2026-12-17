"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/TextArea";
import { EditStamp, StoreInfo, UpdateSiteSettingsPayload } from "../settings.types";
import { formatStamp } from "../settings.helpers";

type Result = { success: boolean; message: string };

type StoreInfoFormValues = {
  name:string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  legalName: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  copyrightText: string;
  description?:string;
  tagline?:string;
  locale?:string;


  //market field
    country?:string;
    currency?:string;
    language?:string;

  
};

type StoreInfoFormProps = {
  storeInfo: StoreInfo;
  stamp?: EditStamp;
  saving: boolean;
  onSave: (payload: UpdateSiteSettingsPayload) => Promise<Result>;
};

const labelClass = "mb-1.5 block text-[13px] font-normal text-muted-foreground";

const toValues = (info: StoreInfo): StoreInfoFormValues => ({
  name:info.name ??"",
  email: info.contact?.email ?? "",
  phone: info.contact?.phone ?? "",
  whatsapp: info.contact?.whatsapp ?? "",
  address: info.contact?.address ?? "",
  legalName: info.legalName ?? "",
  instagram: info.social?.instagram ?? "",
  facebook: info.social?.facebook ?? "",
  tiktok: info.social?.tiktok ?? "",
  copyrightText: info.footer?.copyright ?? "",
  tagline:info.tagline??"",
  description:info.description ??"",
  locale: info.locale ??"",
      country:info.market.country??"",
    currency:info.market.currency ??"",
    language:info.market.language ??""

});

const toNull = (val: string): string | null => {
  const trimmed = val.trim();
  return trimmed ? trimmed : null;
};

export function StoreInfoForm({ storeInfo, stamp, saving, onSave }: StoreInfoFormProps) {
  const [form, setForm] = useState<StoreInfoFormValues>(() => toValues(storeInfo));

  useEffect(() => {
    setForm(toValues(storeInfo));
  }, [storeInfo]);

  const initial = toValues(storeInfo);
  const dirty = (Object.keys(initial) as (keyof StoreInfoFormValues)[]).some(
    (k) => form[k] !== initial[k],
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload: UpdateSiteSettingsPayload = {
      name:toNull(form.name),
      email: toNull(form.email),
      phone: toNull(form.phone),
      whatsapp: toNull(form.whatsapp),
      address: toNull(form.address),
      legalName: toNull(form.legalName),
      social: {
        instagram: toNull(form.instagram),
        facebook: toNull(form.facebook),
        tiktok: toNull(form.tiktok),
      },
      copyrightText: toNull(form.copyrightText),
      tagline: toNull(form.tagline??""),
            description: toNull(form.description??""),
            locale: toNull(form.locale??""),

            market:{
  country: toNull(form.country ??""),
        currency: toNull(form.currency ??""),
        language: toNull(form.language ?? ""),
            }

    };

    await onSave(payload);
  };

  return (
    <Card className="rounded-2xl p-[18px] shadow-none">
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <div>
          <h2 className="text-[15px] font-semibold">Store info</h2>
          <p className="text-[13px] text-muted-foreground">
            Shown in the storefront footer, Contact page and emails.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
               <div>
            <Label htmlFor="si-name" className={labelClass}>Name</Label>
            <Input
              id="si-name"
              className="h-11 rounded-[10px] bg-white"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div>
            <Label htmlFor="si-legalName" className={labelClass}>Legal name</Label>
            <Input
              id="si-legalName"
              className="h-11 rounded-[10px] bg-white"
              value={form.legalName}
              onChange={(e) => setForm((f) => ({ ...f, legalName: e.target.value }))}
            />
          </div>

          <div>
            <Label htmlFor="si-email" className={labelClass}>Email</Label>
            <Input
              id="si-email"
              type="email"
              className="h-11 rounded-[10px] bg-white"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>



              <div>
            <Label htmlFor="si-tagline" className={labelClass}>Tagline</Label>
            <Input
              id="si-tagline"
              type="text"
              className="h-11 rounded-[10px] bg-white"
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
            />
          </div>
          


                  <div>
            <Label htmlFor="si-description" className={labelClass}>Description</Label>
            <Input
              id="si-description"
              type="text"
              className="h-11 rounded-[10px] bg-white"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>


          <div>
            <Label htmlFor="si-phone" className={labelClass}>Phone</Label>
            <Input
              id="si-phone"
              placeholder="+923001112233"
              className="h-11 rounded-[10px] bg-white"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>

          <div>
            <Label htmlFor="si-whatsapp" className={labelClass}>WhatsApp</Label>
            <Input
              id="si-whatsapp"
              placeholder="923001112232"
              className="h-11 rounded-[10px] bg-white"
              value={form.whatsapp}
              onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))}
            />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="si-address" className={labelClass}>Address</Label>
            <Textarea
              id="si-address"
              rows={2}
              className="rounded-[10px] bg-white"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>
           <div>
            <Label htmlFor="si-locale" className={labelClass}>Locale</Label>
            <Input
              id="si-locale"
              placeholder="locale"
              className="h-11 rounded-[10px] bg-white"
              value={form.locale}
              onChange={(e) => setForm((f) => ({ ...f, locale: e.target.value }))}
            />
          </div>
    <div>
            <Label htmlFor="si-locale" className={labelClass}>Country</Label>
            <Input
              id="si-country"
              placeholder="Country"
              className="h-11 rounded-[10px] bg-white"
              value={form.country}
              onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
            />
          </div>

           <div>
            <Label htmlFor="si-locale" className={labelClass}>Currency</Label>
            <Input
              id="si-currency"
              placeholder="Currency"
              className="h-11 rounded-[10px] bg-white"
              value={form.currency}
              onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
            />
          </div>

           <div>
            <Label htmlFor="si-language" className={labelClass}>Language</Label>
            <Input
              id="si-language"
              placeholder="Language"
              className="h-11 rounded-[10px] bg-white"
              value={form.language}
              onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
            />
          </div>



        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="si-instagram" className={labelClass}>Instagram</Label>
            <Input
              id="si-instagram"
              placeholder="https://instagram.com/..."
              className="h-11 rounded-[10px] bg-white"
              value={form.instagram}
              onChange={(e) => setForm((f) => ({ ...f, instagram: e.target.value }))}
            />
          </div>

          <div>
            <Label htmlFor="si-facebook" className={labelClass}>Facebook</Label>
            <Input
              id="si-facebook"
              placeholder="https://facebook.com/..."
              className="h-11 rounded-[10px] bg-white"
              value={form.facebook}
              onChange={(e) => setForm((f) => ({ ...f, facebook: e.target.value }))}
            />
          </div>

          <div>
            <Label htmlFor="si-tiktok" className={labelClass}>TikTok</Label>
            <Input
              id="si-tiktok"
              placeholder="https://tiktok.com/@..."
              className="h-11 rounded-[10px] bg-white"
              value={form.tiktok}
              onChange={(e) => setForm((f) => ({ ...f, tiktok: e.target.value }))}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="si-copyrightText" className={labelClass}>Copyright text</Label>
          <Input
            id="si-copyrightText"
            className="h-11 rounded-[10px] bg-white"
            value={form.copyrightText}
            onChange={(e) => setForm((f) => ({ ...f, copyrightText: e.target.value }))}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-muted-foreground">
            Last edited by {stamp?.updatedBy ?? "—"}, {formatStamp(stamp?.updatedAt)}. Every change is logged.
          </p>
          <Button type="submit" disabled={saving || !dirty} className="min-h-11 cursor-pointer rounded-[10px]">
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Card>
  );
}