import { Category, CategoryNode } from "./categories.types";

/** Deepest level allowed in the storefront menu (e.g. Women › Clothing › Eastern RTW › Kurta set). */
export const MAX_CATEGORY_DEPTH = 4;

const bySortOrder = (a: Category, b: Category) =>
  a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);

export function buildCategoryTree(list: Category[]): CategoryNode[] {
  console.log('[buildCategoryTree]',list)
  const walk = (parentId: string | null, depth: number): CategoryNode[] =>
    list
      .filter((c) => (c.parentId || null) === parentId)
      .sort(bySortOrder)
      .map((c) => ({ ...c, depth, children: walk(c.id, depth + 1) }));
  return walk(null, 1);
}

export function getSiblings(list: Category[], parentId: string | null) {
  return list.filter((c) => c.parentId === parentId).sort(bySortOrder);
}

/**
 * Puts category `id` at `position` (1 = first) under `parentId` and renumbers
 * that level 1, 2, 3… so there are no gaps or duplicates. `list` must already
 * contain the category with its new parent.
 */
export function placeInSiblings(list: Category[], id: string, parentId: string | null, position: number, imageKey?: string | null): Category[] {
  const others = getSiblings(list, parentId).filter((c) => c.id !== id);
  const pos = Math.min(Math.max(1, Math.round(position) || 1), others.length + 1);
  const ordered = others.map((c) => c.id);
  ordered.splice(pos - 1, 0, id);
  return list.map((c) => {
    const i = ordered.indexOf(c.id);
    return i === -1 ? c : { ...c, sortOrder: i + 1 };
  });
}

/** Renumbers one level 1, 2, 3… (after a category leaves it). */
export const renumberSiblings = (list: Category[], parentId: string | null): Category[] => {
  const ordered = getSiblings(list, parentId).map((c) => c.id);
  return list.map((c) => {
    const i = ordered.indexOf(c.id);
    return i === -1 ? c : { ...c, sortOrder: i + 1 };
  });
};

/** Root → category chain. */
export function getCategoryPath(list: Category[], id: string): Category[] {
  const path: Category[] = [];
  let current = list.find((c) => c.id === id);
  while (current) {
    path.unshift(current);
    const parentId: string | null = current.parentId;
    current = parentId ? list.find((c) => c.id === parentId) : undefined;
  }
  return path;
}



/** Every category of a nested tree (or an already flat list), parents before children. */
export const toFlatList = (list: Category[]): Category[] => {
  const map = new Map<string, Category>();
  const walk = (nodes: Category[]) => {
    for (const node of nodes) {
      if (!map.has(node.id)) map.set(node.id, node);
      if (node.children?.length) walk(node.children);
    }
  };
  walk(list);
  return Array.from(map.values());
};


export function getCategoryDepth(list: Category[], id: string) {
  const flat = toFlatList(list);
return getCategoryPath(flat, id).length;}

export function getDescendantIds(list: Category[], id: string): string[] {
  const flat = toFlatList(list);
  const children = flat.filter((c) => c.parentId === id);
  return children.flatMap((c) => [c.id, ...getDescendantIds(flat, c.id)]);
}

export function hasChildren(list: Category[], id: string) {
  const flat = toFlatList(list);
  const target = flat.find((c) => c.id === id);
  return Boolean(target?.children?.length) || flat.some((c) => c.parentId === id);
}
/** A category can take sub-categories if it holds no products and is above the max depth. */
export function canHaveChildren(list: Category[], id: string) {
  const flat = toFlatList(list);
  const category = flat.find((c) => c.id === id);
  if (!category) return false;

  return (
    (category.productCount ?? 0) === 0 &&
    getCategoryDepth(flat, id) < MAX_CATEGORY_DEPTH
  );
}

export const formatCategoryPath = (path: Category[], sep = " › ") =>
  path.map((c) => c.name).join(sep);

/** Leaf categories are the only ones that accept products. */
export function getLeafCategories(list: Category[]) {
  return list.filter((c) => !hasChildren(list, c.id));
}

/**
 * Categories that may become the parent of `selfId`:
 * not itself or a descendant, not holding products, and not at max depth.
 */
export function getParentOptions(list: Category[], selfId?: string) {
  const blocked = new Set(
    selfId ? [selfId, ...getDescendantIds(list, selfId)] : [],
  );
  return list
    .filter(
      (c) =>
        !blocked.has(c.id) &&
        c.productCount === 0 &&
        getCategoryDepth(list, c.id) < MAX_CATEGORY_DEPTH,
    )
    .map((c) => ({
      id: c.id,
      label: formatCategoryPath(getCategoryPath(list, c.id)),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}






//new function

export const findCategoryRecursive = (
  items: Category[],
  id: string,
): Category | undefined => {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children?.length) {
      const found = findCategoryRecursive(item.children, id);
      if (found) return found;
    }
  }
  return undefined;
};

export const replaceCategoryRecursive = (
  items: Category[],
  id: string,
  updater: (cat: Category) => Category,
): Category[] =>
  items.map((item) => {
    if (item.id === id) return updater(item);
    if (item.children?.length) {
      return {
        ...item,
        children: replaceCategoryRecursive(item.children, id, updater),
      };
    }
    return item;
  });

export const removeCategoryRecursive = (items: Category[], id: string): Category[] =>
  items
    .filter((item) => item.id !== id)
    .map((item) =>
      item.children?.length
        ? { ...item, children: removeCategoryRecursive(item.children, id) }
        : item,
    );

    export const hasChildrenRecursive = (
  items: Category[],
  id: string,
  fallbackHasChildren: (cats: Category[], targetId: string) => boolean,
): boolean => {
  const target = findCategoryRecursive(items, id);
  if (target?.children?.length) return true;
  return fallbackHasChildren(items, id);
};




type CategoryLike = {
  id: string;
  name: string;
  children?: ReadonlyArray<CategoryLike> | null;
};

export const flattenCategories = (
  nodes?: ReadonlyArray<CategoryLike> | null,
  parentPath = "",
): { value: string; label: string }[] => {
  if (!nodes?.length) return [];

  const result: { value: string; label: string }[] = [];

  for (const node of nodes) {
    const label = parentPath ? `${parentPath} / ${node.name}` : node.name;
    result.push({ value: node.id, label });

    if (node.children?.length) {
      result.push(...flattenCategories(node.children, label));
    }
  }

  return result;
};

/** Select / picker options of the whole tree: "Women › Clothing › Kurta", A to Z. */
export function categoryPathOptions(list: Category[]): { value: string; label: string }[] {
  const flat = toFlatList(list);
  return flat
    .map((c) => ({ value: c.id, label: formatCategoryPath(getCategoryPath(flat, c.id)) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}
