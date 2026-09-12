'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type FieldConfig = { key: string; label: string; placeholder: string; multiline: boolean };
type Kind = 'faq' | 'cards' | 'raw';

const FAQ_FIELDS: FieldConfig[] = [
  {
    key: 'question',
    label: 'Question',
    placeholder: 'e.g. How often should I replace the filter?',
    multiline: false,
  },
  {
    key: 'answer',
    label: 'Answer',
    placeholder: 'e.g. Every 3 months under normal use.',
    multiline: true,
  },
];

const CARD_FIELDS: FieldConfig[] = [
  { key: 'title', label: 'Title', placeholder: 'e.g. Fast Installation', multiline: false },
  {
    key: 'description',
    label: 'Description',
    placeholder: 'e.g. Set up in under 30 minutes.',
    multiline: true,
  },
];

function detectKind(sectionType: string): Kind {
  if (sectionType === 'FAQ') return 'faq';
  if (sectionType === 'Cards') return 'cards';
  return 'raw';
}

function jsonKeyForKind(kind: Exclude<Kind, 'raw'>): 'faqs' | 'items' {
  return kind === 'faq' ? 'faqs' : 'items';
}

/** True when the stored value is empty, or already the guided {[key]:[...]} shape for this kind. */
function isGuidedShape(value: string, kind: Exclude<Kind, 'raw'>): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      Array.isArray((parsed as Record<string, unknown>)[jsonKeyForKind(kind)])
    );
  } catch {
    return false;
  }
}

type ParsedRoot = {
  items: Record<string, string>[];
  rest: Record<string, unknown>;
};

function parseRoot(value: string, kind: Exclude<Kind, 'raw'>): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) return { items: [], rest: {} };

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const key = jsonKeyForKind(kind);
    const raw = parsed[key];
    const items = Array.isArray(raw)
      ? raw.filter(
          (item): item is Record<string, string> => typeof item === 'object' && item !== null,
        )
      : [];
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- deliberately destructured out of `rest`.
    const { [key]: _omitted, ...rest } = parsed;
    return { items, rest };
  } catch {
    return { items: [], rest: {} };
  }
}

function serializeItems(
  items: Record<string, string>[],
  kind: Exclude<Kind, 'raw'>,
  rest: Record<string, unknown>,
): string {
  if (items.length === 0 && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, [jsonKeyForKind(kind)]: items }, null, 2);
}

export function StructuredContentEditor({
  sectionType,
  value,
  onChange,
  error,
}: {
  sectionType: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const kind = detectKind(sectionType);
  const useGuidedEditor = kind !== 'raw' && isGuidedShape(value, kind);

  if (!useGuidedEditor) {
    return (
      <div>
        <Textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Optional structured content for this section type, as JSON."
          className="text-saat-ink min-h-24 rounded-lg border-[#CAD2DE] bg-white font-mono text-[11px] leading-relaxed"
        />
        {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
        <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">
          {kind === 'raw'
            ? "This section type doesn't have a guided editor yet — enter JSON directly, or leave it empty."
            : "The saved content isn't in the guided editor's format — edit the raw JSON here, or clear it to start over with the guided editor."}
        </span>
      </div>
    );
  }

  const guidedKind: Exclude<Kind, 'raw'> = kind;
  const { items, rest } = parseRoot(value, guidedKind);
  const fields = guidedKind === 'faq' ? FAQ_FIELDS : CARD_FIELDS;
  const itemNoun = guidedKind === 'faq' ? 'Question' : 'Card';

  function updateItem(index: number, key: string, next: string) {
    onChange(
      serializeItems(
        items.map((item, i) => (i === index ? { ...item, [key]: next } : item)),
        guidedKind,
        rest,
      ),
    );
  }

  function addItem() {
    const blank = Object.fromEntries(fields.map((field) => [field.key, '']));
    onChange(serializeItems([...items, blank], guidedKind, rest));
  }

  function removeItem(index: number) {
    onChange(
      serializeItems(
        items.filter((_, i) => i !== index),
        guidedKind,
        rest,
      ),
    );
  }

  return (
    <div className="space-y-2.5">
      {items.length === 0 && (
        <p className="text-saat-muted text-[10px] leading-snug">
          No {itemNoun.toLowerCase()}s yet. Add at least one to show structured content for this
          section on the public site.
        </p>
      )}

      {items.map((item, index) => (
        <div
          key={index}
          className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
        >
          {fields.map((field) => {
            const fieldId = `structured-content-${guidedKind}-${index}-${field.key}`;
            return (
              <div key={field.key} className={field.multiline ? 'sm:col-span-2' : ''}>
                <Label
                  htmlFor={fieldId}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  {field.label}
                </Label>
                {field.multiline ? (
                  <Textarea
                    id={fieldId}
                    value={item[field.key] ?? ''}
                    onChange={(event) => updateItem(index, field.key, event.target.value)}
                    placeholder={field.placeholder}
                    className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
                  />
                ) : (
                  <Input
                    id={fieldId}
                    value={item[field.key] ?? ''}
                    onChange={(event) => updateItem(index, field.key, event.target.value)}
                    placeholder={field.placeholder}
                    className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                  />
                )}
              </div>
            );
          })}
          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
            >
              Remove {itemNoun}
            </button>
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={addItem}
        className="h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
      >
        + Add {itemNoun}
      </Button>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
