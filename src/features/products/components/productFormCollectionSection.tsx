"use client";

import { useEffect, useState } from "react";
import { Check, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCollectionsStore } from "@/features/collections/collections.store";
import type { Collection } from "@/features/collections/collections.types";
import { FieldError, FieldHint, FormCard, ds } from "./ProductFormParts";

const SEARCH_DELAY_MS = 300;
const PAGE_LIMIT = 20;

type ProductCollectionsCardProps = {
  /** Existing collections on the product (used in edit/view mode). */
  collections?: Collection[] | null;
  /** Chosen collection ids. */
  value: string[];
  onChange: (ids: string[]) => void;
  readOnly?: boolean;
  error?: string;
};

export function ProductCollectionsCard({
  collections: initialCollections,
  value,
  onChange,
  readOnly,
  error,
}: ProductCollectionsCardProps) {
  const { collections, loading, fetchCollections } = useCollectionsStore();
  const [search, setSearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [known, setKnown] = useState<Record<string, Collection>>({});

  const trimmedSearch = search.trim();

  // Seed initial product collections so edit-mode chips show names right away.
  useEffect(() => {
    if (!initialCollections?.length) return;
    setKnown((prev) => {
      const next = { ...prev };
      for (const c of initialCollections) {
        if (c?.id) {
          next[c.id] = { ...prev[c.id], ...c };
        }
      }
      return next;
    });
  }, [initialCollections]);

  // Only call the API when the user types a search query.
  useEffect(() => {
    if (!trimmedSearch) return;

    const timer = setTimeout(() => {
      fetchCollections({ page: 1, limit: PAGE_LIMIT, search: trimmedSearch });
    }, SEARCH_DELAY_MS);

    return () => clearTimeout(timer);
  }, [trimmedSearch, fetchCollections]);

  // Remember collections returned from search so selected chips keep their names.
  useEffect(() => {
    if (!collections.length) return;
    setKnown((prev) => {
      const next = { ...prev };
      for (const c of collections) {
        if (c?.id) {
          next[c.id] = { ...prev[c.id], ...c };
        }
      }
      return next;
    });
  }, [collections]);

  const uniqueIds = Array.from(new Set(value));
  const isChosen = (id: string) => uniqueIds.includes(id);
  const add = (id: string) => !isChosen(id) && onChange([...uniqueIds, id]);
  const remove = (id: string) => onChange(uniqueIds.filter((x) => x !== id));
  const toggle = (id: string) => (isChosen(id) ? remove(id) : add(id));

  const results = trimmedSearch ? collections.filter((c) => c.isActive || isChosen(c.id)) : [];
  const showDropdown = !readOnly && dropdownOpen && Boolean(trimmedSearch);

  return (
    <FormCard
      id="h-collections"
      title="Collections"
      description="Where this product shows on the storefront. You can pick more than one."
    >
      {/* ── Chosen collections as chips ── */}
      {uniqueIds.length > 0 ? (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Chosen collections">
          {uniqueIds.map((id) => {
            const c = known[id];
            return (
              <li
                key={id}
                className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#E3D4CA] bg-[#FBF8F6] py-1 pl-3 pr-1 text-[13px]"
              >
                <span className="max-w-[180px] truncate">{c?.name ?? "Loading..."}</span>
                {c && c.isActive === false && <span className="text-xs text-[#8A7B73]">· hidden</span>}
                {!readOnly && (
                  <button
                    type="button"
                    aria-label={`Remove ${c?.name ?? "collection"}`}
                    className="grid h-6 w-6 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[#8A7B73] hover:bg-[#E3D4CA] hover:text-[#1F1A17]"
                    onClick={() => remove(id)}
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <FieldHint>{readOnly ? "Not in any collection." : "None chosen yet. Optional."}</FieldHint>
      )}

      {/* ── Search input + floating scrollable dropdown ── */}
      {!readOnly && (
        <div
          className="relative"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setDropdownOpen(false);
            }
          }}
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A7B73]" />
            <input
              aria-label="Search collections"
              className={cn(ds.input, "pl-9")}
              placeholder="Search collections"
              value={search}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setSearch(e.target.value);
                setDropdownOpen(true);
              }}
            />
          </div>

          {showDropdown && (
            <div
              role="listbox"
              aria-label="Collection search results"
              className={cn(
                "absolute left-0 right-0 top-full z-20 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-[#E3D4CA] bg-white p-1.5 shadow-lg",
                loading && "opacity-75",
              )}
            >
              {loading && results.length === 0 ? (
                <p className={cn(ds.sub, "px-2.5 py-2")}>Searching...</p>
              ) : results.length === 0 ? (
                <p className={cn(ds.sub, "px-2.5 py-2")}>No collection matches “{trimmedSearch}”.</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
                  {results.map((c) => {
                    const chosen = isChosen(c.id);
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={chosen}
                          className={cn(
                            "flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-2.5 py-1.5 text-left text-sm hover:bg-[#FBF8F6]",
                            chosen && "bg-[#FBF8F6] font-medium",
                          )}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => toggle(c.id)}
                        >
                          <span
                            className={cn(
                              "grid h-4 w-4 flex-none place-items-center rounded border",
                              chosen ? "border-[#A9461F] bg-[#A9461F] text-white" : "border-[#C9B8AD] bg-white",
                            )}
                            aria-hidden="true"
                          >
                            {chosen && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                          <span className="min-w-0 flex-1 truncate">{c.name}</span>
                          {c.isActive === false && <span className="text-xs text-[#8A7B73]">Hidden</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <FieldError>{error}</FieldError>
    </FormCard>
  );
}