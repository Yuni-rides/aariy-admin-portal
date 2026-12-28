"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/TextArea";
import {
  FOOTER_TEXT_MAX,
  MAX_FOOTER_COLUMNS,
  MAX_FOOTER_LINKS,
  STOREFRONT_SCREENS,
  isFooterUrl,
  move,
} from "../footer.helpers";
import { FooterGroup, FooterLink, FooterPayload, StoreInfo, StorefrontPage } from "../settings.types";

type FooterTabProps = {
  footer: StoreInfo["footer"];
  /** Published pages can be picked as a link. */
  pages: StorefrontPage[];
  saving: boolean;
  onSave: (payload: FooterPayload) => Promise<{ success: boolean; message: string }>;
};

const labelClass = "mb-1.5 block text-[13px] font-normal text-muted-foreground";
const inputClass = "h-11 rounded-[10px] bg-white";
const iconBtn = "h-11 w-9 shrink-0 cursor-pointer rounded-[10px] px-0";

export function FooterTab({ footer, pages, saving, onSave }: FooterTabProps) {
  const [groups, setGroups] = useState<FooterGroup[]>(footer.groups);
  const [text, setText] = useState(footer.text ?? "");
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    setGroups(footer.groups);
    setText(footer.text ?? "");
    setShowErrors(false);
  }, [footer]);

  const dirty = text !== (footer.text ?? "") || JSON.stringify(groups) !== JSON.stringify(footer.groups);
  const valid = groups.every(
    (g) => g.title.trim() && g.links.every((l) => l.label.trim() && isFooterUrl(l.url.trim())),
  );

  const setGroup = (at: number, patch: Partial<FooterGroup>) =>
    setGroups((all) => all.map((g, i) => (i === at ? { ...g, ...patch } : g)));
  const setLink = (at: number, linkAt: number, patch: Partial<FooterLink>) =>
    setGroup(at, {
      links: groups[at].links.map((l, i) => (i === linkAt ? { ...l, ...patch } : l)),
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    if (!valid) return;
    await onSave({ footerText: text.trim() || null, footerGroups: groups });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <datalist id="footer-urls">
        {STOREFRONT_SCREENS.map((s) => (
          <option key={s.url} value={s.url}>
            {s.label}
          </option>
        ))}
        {pages
          .filter((p) => p.status === "PUBLISHED" && !STOREFRONT_SCREENS.some((s) => s.url === p.path))
          .map((p) => (
            <option key={p.id} value={p.path}>
              {p.title}
            </option>
          ))}
      </datalist>

      <Card className="rounded-2xl p-[18px] shadow-none">
        <h2 className="text-[15px] font-semibold">Footer text</h2>
        <p className="mb-3 text-[13px] text-muted-foreground">
          Shown under the logo. Empty: the tagline is shown. Email, phone, social links and copyright are in Store info.
        </p>
        <Label htmlFor="ft-text" className={labelClass}>Text</Label>
        <Textarea
          id="ft-text"
          rows={2}
          maxLength={FOOTER_TEXT_MAX}
          className="rounded-[10px] bg-white"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        {groups.map((group, at) => (
          // Columns have no id; the position is what identifies them here.
          <Card key={at} className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
            <div className="flex items-end gap-1">
              <div className="min-w-0 flex-1">
                <Label htmlFor={`ft-${at}`} className={labelClass}>Column title</Label>
                <Input
                  id={`ft-${at}`}
                  maxLength={40}
                  className={inputClass}
                  value={group.title}
                  aria-invalid={showErrors && !group.title.trim()}
                  onChange={(e) => setGroup(at, { title: e.target.value })}
                />
              </div>
              <Button type="button" variant="ghost" className={iconBtn} aria-label={`Move ${group.title || "column"} earlier`} disabled={at === 0} onClick={() => setGroups(move(groups, at, -1))}>
                <ArrowUp />
              </Button>
              <Button type="button" variant="ghost" className={iconBtn} aria-label={`Move ${group.title || "column"} later`} disabled={at === groups.length - 1} onClick={() => setGroups(move(groups, at, 1))}>
                <ArrowDown />
              </Button>
              <Button type="button" variant="ghost" className={`${iconBtn} text-destructive`} aria-label={`Remove ${group.title || "column"}`} onClick={() => setGroups(groups.filter((_, i) => i !== at))}>
                <Trash2 />
              </Button>
            </div>
            {showErrors && !group.title.trim() && <p className="text-xs text-destructive">Give the column a title</p>}

            <ul className="flex flex-col gap-2">
              {group.links.map((link, i) => {
                const name = link.label || `link ${i + 1}`;
                const badLabel = showErrors && !link.label.trim();
                const badUrl = showErrors && !isFooterUrl(link.url.trim());
                return (
                  <li key={i}>
                    <div className="flex items-center gap-1">
                      <Input
                        aria-label={`Label of ${name}`}
                        placeholder="Label"
                        maxLength={60}
                        className={`${inputClass} min-w-0 flex-1`}
                        value={link.label}
                        aria-invalid={badLabel}
                        onChange={(e) => setLink(at, i, { label: e.target.value })}
                      />
                      <Input
                        aria-label={`Address of ${name}`}
                        placeholder="/about or https://"
                        list="footer-urls"
                        maxLength={300}
                        className={`${inputClass} min-w-0 flex-1`}
                        value={link.url}
                        aria-invalid={badUrl}
                        onChange={(e) => setLink(at, i, { url: e.target.value })}
                      />
                      <Button type="button" variant="ghost" className={iconBtn} aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => setGroup(at, { links: move(group.links, i, -1) })}>
                        <ArrowUp />
                      </Button>
                      <Button type="button" variant="ghost" className={iconBtn} aria-label={`Move ${name} down`} disabled={i === group.links.length - 1} onClick={() => setGroup(at, { links: move(group.links, i, 1) })}>
                        <ArrowDown />
                      </Button>
                      <Button type="button" variant="ghost" className={`${iconBtn} text-destructive`} aria-label={`Remove ${name}`} onClick={() => setGroup(at, { links: group.links.filter((_, x) => x !== i) })}>
                        <Trash2 />
                      </Button>
                    </div>
                    {(badLabel || badUrl) && (
                      <p className="mt-1 text-xs text-destructive">
                        {badLabel ? "Add a label" : "Use an address like /about, or a full link starting with https://"}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            <Button
              type="button"
              variant="secondary"
              className="min-h-11 cursor-pointer self-start rounded-[10px]"
              disabled={group.links.length >= MAX_FOOTER_LINKS}
              onClick={() => setGroup(at, { links: [...group.links, { label: "", url: "" }] })}
            >
              <Plus /> Add link
            </Button>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          className="min-h-11 cursor-pointer rounded-[10px]"
          disabled={groups.length >= MAX_FOOTER_COLUMNS}
          onClick={() => setGroups([...groups, { title: "", links: [] }])}
        >
          <Plus /> Add column
        </Button>
        <span className="text-[13px] text-muted-foreground">
          {groups.length} of {MAX_FOOTER_COLUMNS} columns
        </span>
        <Button type="submit" disabled={saving || !dirty} className="ml-auto min-h-11 cursor-pointer rounded-[10px]">
          {saving ? "Saving..." : "Save footer"}
        </Button>
      </div>
    </form>
  );
}
