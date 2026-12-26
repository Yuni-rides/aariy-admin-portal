"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { ds } from "@/features/products/components/ProductFormParts";
import { resolveMediaSrc } from "@/features/settings/settings.helpers";
import { apiErrorMessage } from "@/shared/helpers/apiError";
import { PickItem } from "../sales.types";

const SEARCH_DELAY_MS = 300;

type SalePickerProps = {
  label: string;
  placeholder: string;
  selected: PickItem[];
  search: (term: string) => Promise<PickItem[]>;
  onChange: (items: PickItem[]) => void;
};

const Thumb = ({ image }: { image?: string | null }) => {
  const src = resolveMediaSrc(image);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" className="h-8 w-8 flex-none rounded object-cover" /> : null;
};

/** Search and pick several brands, categories or products. */
export function SalePicker({ label, placeholder, selected, search, onChange }: SalePickerProps) {
  const id = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<PickItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let current = true;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const found = await search(term.trim());
        if (current) {
          setOptions(found);
          setError(null);
        }
      } catch (err) {
        if (current) setError(apiErrorMessage(err, "Could not load the list"));
      } finally {
        if (current) setLoading(false);
      }
    }, SEARCH_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [open, term, search]);

  const picked = new Set(selected.map((s) => s.id));
  const left = options.filter((o) => !picked.has(o.id));

  return (
    <div
      ref={boxRef}
      className="flex min-w-0 flex-col gap-1.5"
      onBlur={(e) => {
        if (!boxRef.current?.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id} className={ds.label}>
        {label}
        {selected.length > 0 && <span className="font-normal text-[#6B5E57]">{selected.length} chosen</span>}
      </label>
      {selected.length > 0 && (
        <ul className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
          {selected.map((s) => (
            <li
              key={s.id}
              className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#FBEDE6] py-0.5 pl-3 pr-1 text-[13px]"
            >
              <span className="truncate">{s.name}</span>
              <button
                type="button"
                aria-label={`Remove ${s.name}`}
                className="grid h-7 w-7 flex-none cursor-pointer place-items-center rounded-full border-0 bg-transparent hover:bg-[#F6DDD0]"
                onClick={() => onChange(selected.filter((x) => x.id !== s.id))}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={id}
        className={ds.input}
        placeholder={placeholder}
        value={term}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setTerm(e.target.value);
          setOpen(true);
        }}
      />
      {open && (
        <div className="max-h-52 overflow-y-auto rounded-lg border border-[#EADFD8] bg-white" aria-live="polite">
          {error ? (
            <p className="m-0 px-3 py-2.5 text-[13px] text-[#B3261E]">{error}</p>
          ) : loading ? (
            <p className="m-0 px-3 py-2.5 text-[13px] text-[#6B5E57]">Searching…</p>
          ) : left.length === 0 ? (
            <p className="m-0 px-3 py-2.5 text-[13px] text-[#6B5E57]">Nothing more to add</p>
          ) : (
            left.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => onChange([...selected, o])}
                className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 border-0 border-b border-[#F3ECE7] bg-transparent px-3 py-1.5 text-left text-sm last:border-b-0 hover:bg-[#FBEDE6]"
              >
                <Thumb image={o.image} />
                <span className="min-w-0 flex-1 truncate font-medium">{o.name}</span>
                {o.note && <span className="truncate text-xs text-[#6B5E57]">{o.note}</span>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
