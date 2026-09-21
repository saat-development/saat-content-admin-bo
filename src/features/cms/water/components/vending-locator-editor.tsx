'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type VendingLocatorFields = {
  titleHighlight: string;
};

type ParsedRoot = {
  fields: VendingLocatorFields;
  rest: Record<string, unknown>;
};

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return { fields: { titleHighlight: '' }, rest: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const fields: VendingLocatorFields = {
      titleHighlight: typeof parsed.titleHighlight === 'string' ? parsed.titleHighlight : '',
    };
    const rest = { ...parsed };
    delete rest.titleHighlight;
    return { fields, rest };
  } catch {
    return { fields: { titleHighlight: '' }, rest: {} };
  }
}

function isEmptyFields(fields: VendingLocatorFields): boolean {
  return fields.titleHighlight.trim() === '';
}

function serialize(fields: VendingLocatorFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

export function VendingLocatorEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { fields, rest } = parseRoot(value);

  function update(next: Partial<VendingLocatorFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  return (
    <div className="space-y-2">
      <Label
        htmlFor="vending-locator-title-highlight"
        className="mb-1.5 text-[11px] font-bold text-[#44546F]"
      >
        Title Highlight
      </Label>
      <Input
        id="vending-locator-title-highlight"
        value={fields.titleHighlight}
        onChange={(event) => update({ titleHighlight: event.target.value })}
        placeholder="e.g. Near You."
        className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
      />
      <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">
        The second, differently colored part of the heading (Title covers the first part). The map
        itself shows live vending-machine locations from the backend — not CMS content.
      </span>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
