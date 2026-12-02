"use client";

import { useMemo } from "react";
import { Category } from "@/features/categories/categories.types";
import { CategoryPicker } from "@/features/categories/components/CategoryPicker";
import { FieldHint, FieldLabel } from "./ProductFormParts";

type RawCategory = Category & {
  parentId?: string | null;
  children?: RawCategory[];
  subCategories?: RawCategory[];
};

function normalizeCategoriesForPicker(rawList: RawCategory[]): Category[] {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];

  const flat: Category[] = [];
  const seen = new Set<string>();

  const walk = (items: RawCategory[], parentId: string | null) => {
    for (const item of items) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      const resolvedParentId = item.parentId ?? parentId ?? null;
      flat.push({
        ...item,
        parentId: resolvedParentId,
      } as Category);

      const nested = item.children?.length
        ? item.children
        : item.subCategories?.length
          ? item.subCategories
          : [];
      if (nested.length > 0) {
        walk(nested, item.id);
      }
    }
  };

  walk(rawList, null);
  return flat;
}

type ProductCategoryFieldProps = {
  categories: RawCategory[];
  value: string;
  error?: string;
  onSelectCategory: (categoryId: string) => void;
};

export function ProductCategoryField({
  categories,
  value,
  error,
  onSelectCategory,
}: ProductCategoryFieldProps) {
  const pickerCategories = useMemo(
    () => normalizeCategoriesForPicker(categories),
    [categories],
  );

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor="p-category" required>
        Category (last level)
      </FieldLabel>
      <CategoryPicker
        id="p-category"
        categories={pickerCategories}
        value={value}
        onChange={onSelectCategory}
        error={error}
      />
      <FieldHint>
        Only categories without sub-categories can be picked. Picking one loads its fields below.
      </FieldHint>
    </div>
  );
}