'use client';

import { StringListEditor } from '../../shared/components/string-list-editor';

export type FeaturedProductsFields = {
  productIds: string[];
};

type ParsedRoot = {
  fields: FeaturedProductsFields;
  rest: Record<string, unknown>;
};

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return { fields: { productIds: [] }, rest: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const fields: FeaturedProductsFields = {
      productIds: toStringArray(parsed.productIds),
    };
    const rest = { ...parsed };
    delete rest.productIds;
    return { fields, rest };
  } catch {
    return { fields: { productIds: [] }, rest: {} };
  }
}

function isEmptyFields(fields: FeaturedProductsFields): boolean {
  return fields.productIds.length === 0;
}

function serialize(fields: FeaturedProductsFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

export function hasBlankFeaturedProductIds(value: string): boolean {
  return parseRoot(value).fields.productIds.some((item) => item.trim() === '');
}

export function FeaturedProductsEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { fields, rest } = parseRoot(value);

  function update(next: Partial<FeaturedProductsFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  return (
    <div className="space-y-5">
      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Featured Products</h4>
        <StringListEditor
          idPrefix="featured-product"
          itemLabel="Product"
          items={fields.productIds}
          onChange={(productIds) => update({ productIds })}
          placeholder="e.g. product-001"
        />
        <span className="mt-1.5 block text-[10px] leading-snug text-[#8A96A8]">
          Enter the product ID as used in the SAAT Water catalog. Name, price, image, and
          description come from the product itself, not from this section.
        </span>
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
