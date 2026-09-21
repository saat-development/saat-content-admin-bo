'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import { CONTACT_ICON_SELECT_ITEMS, CONTACT_ICONS, isKnownContactIcon } from './contact-icons';
import { StringListEditor } from './string-list-editor';

export type OfficeDetailItem = {
  icon: string;
  title: string;
  lines: string[];
};

export type ContactOfficeFields = {
  details: OfficeDetailItem[];
  mapQuery: string;
};

type ParsedRoot = {
  fields: ContactOfficeFields;
  rest: Record<string, unknown>;
};

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** True when the stored value is empty, or already `{ details: [...] }` (mapQuery is optional either way). */
function isGuidedShape(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      Array.isArray((parsed as Record<string, unknown>).details)
    );
  } catch {
    return false;
  }
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) return { fields: { details: [], mapQuery: '' }, rest: {} };

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const raw = parsed.details;
    const details = Array.isArray(raw)
      ? raw.filter(isRecord).map((item) => ({
          icon: typeof item.icon === 'string' ? item.icon : '',
          title: typeof item.title === 'string' ? item.title : '',
          lines: toStringArray(item.lines),
        }))
      : [];
    const mapQuery = typeof parsed.mapQuery === 'string' ? parsed.mapQuery : '';
    const rest = { ...parsed };
    delete rest.details;
    delete rest.mapQuery;
    return { fields: { details, mapQuery }, rest };
  } catch {
    return { fields: { details: [], mapQuery: '' }, rest: {} };
  }
}

function isEmptyFields(fields: ContactOfficeFields): boolean {
  return fields.details.length === 0 && fields.mapQuery.trim() === '';
}

function serialize(fields: ContactOfficeFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

export function countInvalidOfficeDetails(value: string): number {
  return parseRoot(value).fields.details.filter(
    (detail) =>
      !detail.title.trim() ||
      detail.lines.length === 0 ||
      detail.lines.some((line) => !line.trim()),
  ).length;
}

export function ContactOfficeEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const useGuidedEditor = isGuidedShape(value);

  if (!useGuidedEditor) {
    return (
      <div>
        <Textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Optional structured content for this section, as JSON."
          className="text-saat-ink min-h-24 rounded-lg border-[#CAD2DE] bg-white font-mono text-[11px] leading-relaxed"
        />
        {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
        <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">
          The saved content isn&apos;t in the guided editor&apos;s format — edit the raw JSON here,
          or clear it to start over with the guided editor.
        </span>
      </div>
    );
  }

  const { fields, rest } = parseRoot(value);

  function update(next: Partial<ContactOfficeFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  function updateDetail(index: number, next: Partial<OfficeDetailItem>) {
    update({
      details: fields.details.map((detail, i) => (i === index ? { ...detail, ...next } : detail)),
    });
  }

  function addDetail() {
    update({ details: [...fields.details, { icon: '', title: '', lines: [] }] });
  }

  function removeDetail(index: number) {
    update({ details: fields.details.filter((_, i) => i !== index) });
  }

  return (
    <div className="space-y-5">
      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Office Details</h4>
        <div className="space-y-2.5">
          {fields.details.length === 0 && (
            <p className="text-saat-muted text-[10px] leading-snug">No office details yet.</p>
          )}

          {fields.details.map((detail, index) => {
            const iconIsKnown = isKnownContactIcon(detail.icon);

            return (
              <div
                key={index}
                className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
              >
                <p className="text-saat-ink text-[10px] font-bold sm:col-span-2">
                  Office Detail {index + 1}
                </p>

                <div>
                  <Label
                    htmlFor={`contact-office-${index}-icon`}
                    className="mb-1 block text-[10px] font-bold text-[#44546F]"
                  >
                    Icon
                  </Label>
                  <Select
                    value={iconIsKnown ? detail.icon : ''}
                    items={CONTACT_ICON_SELECT_ITEMS}
                    onValueChange={(next) => {
                      if (next) updateDetail(index, { icon: next });
                    }}
                  >
                    <SelectTrigger
                      id={`contact-office-${index}-icon`}
                      className="text-saat-ink h-9 w-full rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                    >
                      <SelectValue placeholder="Select icon" />
                    </SelectTrigger>
                    <SelectContent align="start" alignItemWithTrigger={false}>
                      {CONTACT_ICONS.map((icon) => (
                        <SelectItem key={icon} value={icon}>
                          {icon}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!iconIsKnown && detail.icon && (
                    <span className="mt-1 block text-[9px] leading-snug text-[#8A96A8]">
                      Legacy value &quot;{detail.icon}&quot; isn&apos;t one of the supported icons —
                      it&apos;s kept as-is until you pick a replacement above.
                    </span>
                  )}
                </div>

                <div>
                  <Label
                    htmlFor={`contact-office-${index}-title`}
                    className="mb-1 block text-[10px] font-bold text-[#44546F]"
                  >
                    Title
                  </Label>
                  <Input
                    id={`contact-office-${index}-title`}
                    value={detail.title}
                    onChange={(event) => updateDetail(index, { title: event.target.value })}
                    placeholder="e.g. Main Office"
                    className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <h5 className="text-saat-ink mb-1.5 text-[10px] font-bold">Lines</h5>
                  <StringListEditor
                    idPrefix={`contact-office-${index}-line`}
                    itemLabel="Line"
                    items={detail.lines}
                    onChange={(lines) => updateDetail(index, { lines })}
                    placeholder="e.g. 123 Example Street"
                  />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => removeDetail(index)}
                    className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
                  >
                    Remove Office Detail
                  </button>
                </div>
              </div>
            );
          })}

          <Button
            type="button"
            variant="outline"
            onClick={addDetail}
            className="h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
          >
            + Add Office Detail
          </Button>
        </div>
      </div>

      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Map</h4>
        <Label
          htmlFor="contact-office-map-query"
          className="mb-1.5 block text-[10px] font-bold text-[#44546F]"
        >
          Map Query
        </Label>
        <Input
          id="contact-office-map-query"
          value={fields.mapQuery}
          onChange={(event) => update({ mapQuery: event.target.value })}
          placeholder="e.g. SAAT Wash Phnom Penh"
          className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
        />
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
