'use client';

import { StringListEditor } from '../../shared/components/string-list-editor';

export type AboutPreviewFields = {
  highlights: string[];
};

type ParsedRoot = {
  fields: AboutPreviewFields;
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
    return { fields: { highlights: [] }, rest: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    // Legacy content saved this field under its old name, checklistItems —
    // fall back to it when highlights is absent, so stored items aren't
    // silently blanked out the next time this section is saved.
    const fields: AboutPreviewFields = {
      highlights: Array.isArray(parsed.highlights)
        ? toStringArray(parsed.highlights)
        : toStringArray(parsed.checklistItems),
    };
    const rest = { ...parsed };
    delete rest.highlights;
    delete rest.checklistItems;
    return { fields, rest };
  } catch {
    return { fields: { highlights: [] }, rest: {} };
  }
}

function isEmptyFields(fields: AboutPreviewFields): boolean {
  return fields.highlights.length === 0;
}

function serialize(fields: AboutPreviewFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

export function hasBlankAboutPreviewChecklistItems(value: string): boolean {
  return parseRoot(value).fields.highlights.some((item) => item.trim() === '');
}

export function AboutPreviewEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { fields, rest } = parseRoot(value);

  function update(next: Partial<AboutPreviewFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  return (
    <div className="space-y-5">
      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Checklist Items</h4>
        <StringListEditor
          idPrefix="about-preview-checklist-item"
          itemLabel="Checklist Item"
          items={fields.highlights}
          onChange={(highlights) => update({ highlights })}
          placeholder="e.g. Reliable service"
        />
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
