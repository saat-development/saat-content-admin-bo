'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type StandardCardItem = { title: string; description: string; letter?: string };

export type StandardCardsJsonKey = 'items' | 'features';

type ParsedRoot = {
  cardItems: StandardCardItem[];
  rest: Record<string, unknown>;
};

function isStandardCardItem(value: unknown): value is StandardCardItem {
  return typeof value === 'object' && value !== null;
}

/** True when the stored value is empty, or already `{ [jsonKey]: [...] }`. */
function isGuidedShape(value: string, jsonKey: StandardCardsJsonKey): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      Array.isArray((parsed as Record<string, unknown>)[jsonKey])
    );
  } catch {
    return false;
  }
}

function parseRoot(value: string, jsonKey: StandardCardsJsonKey): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) return { cardItems: [], rest: {} };

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const raw = parsed[jsonKey];
    const cardItems = Array.isArray(raw)
      ? raw.filter(isStandardCardItem).map((item) => ({
          title: typeof item.title === 'string' ? item.title : '',
          description: typeof item.description === 'string' ? item.description : '',
          ...(typeof item.letter === 'string' ? { letter: item.letter } : {}),
        }))
      : [];
    const rest = { ...parsed };
    delete rest[jsonKey];
    return { cardItems, rest };
  } catch {
    return { cardItems: [], rest: {} };
  }
}

/**
 * Number of items currently stored under `jsonKey` in a raw contentJson
 * string. Used outside this component (e.g. form-level validation) to block
 * saving a section with fewer items than the public frontend requires.
 */
export function countStandardCardItems(value: string, jsonKey: StandardCardsJsonKey): number {
  return parseRoot(value, jsonKey).cardItems.length;
}

export function countIncompleteStandardCardItems(
  value: string,
  jsonKey: StandardCardsJsonKey,
): number {
  return parseRoot(value, jsonKey).cardItems.filter(
    (item) => !item.title.trim() || !item.description.trim(),
  ).length;
}

function serializeItems(
  cardItems: StandardCardItem[],
  jsonKey: StandardCardsJsonKey,
  rest: Record<string, unknown>,
): string {
  if (cardItems.length === 0 && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, [jsonKey]: cardItems }, null, 2);
}

export function StandardCardsEditor({
  itemLabel,
  jsonKey = 'items',
  minItems,
  showLetterField = false,
  value,
  onChange,
  error,
}: {
  itemLabel: string;
  jsonKey?: StandardCardsJsonKey;
  /** When set, shows a validation message if fewer items are saved than the public frontend requires. */
  minItems?: number;
  /** Only a handful of consumers (e.g. Water's Core Value) render a per-card letter badge — everyone else (Benefits, Solution, ...) leaves this off and never sees the field. */
  showLetterField?: boolean;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const useGuidedEditor = isGuidedShape(value, jsonKey);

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

  const { cardItems, rest } = parseRoot(value, jsonKey);
  const belowMinimum = typeof minItems === 'number' && cardItems.length < minItems;
  const pluralLabel = `${itemLabel.toLowerCase()}${itemLabel.toLowerCase().endsWith('s') ? '' : 's'}`;

  function updateItem(index: number, key: 'title' | 'description' | 'letter', next: string) {
    onChange(
      serializeItems(
        cardItems.map((item, i) => (i === index ? { ...item, [key]: next } : item)),
        jsonKey,
        rest,
      ),
    );
  }

  function addItem() {
    const blank: StandardCardItem = showLetterField
      ? { title: '', description: '', letter: '' }
      : { title: '', description: '' };
    onChange(serializeItems([...cardItems, blank], jsonKey, rest));
  }

  function removeItem(index: number) {
    onChange(
      serializeItems(
        cardItems.filter((_, i) => i !== index),
        jsonKey,
        rest,
      ),
    );
  }

  return (
    <div className="space-y-2.5">
      {cardItems.length === 0 && !belowMinimum && (
        <p className="text-saat-muted text-[10px] leading-snug">
          No {pluralLabel} yet. Add at least one to show structured content for this section on the
          public site.
        </p>
      )}

      {cardItems.map((item, index) => (
        <div
          key={index}
          className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
        >
          <p className="text-saat-ink text-[10px] font-bold sm:col-span-2">
            {itemLabel} {index + 1}
          </p>

          {showLetterField && (
            <div>
              <Label
                htmlFor={`standard-cards-${itemLabel}-${index}-letter`}
                className="mb-1 block text-[10px] font-bold text-[#44546F]"
              >
                Letter
              </Label>
              <Input
                id={`standard-cards-${itemLabel}-${index}-letter`}
                value={item.letter ?? ''}
                onChange={(event) => updateItem(index, 'letter', event.target.value)}
                placeholder="e.g. S"
                maxLength={3}
                className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
              />
            </div>
          )}

          <div>
            <Label
              htmlFor={`standard-cards-${itemLabel}-${index}-title`}
              className="mb-1 block text-[10px] font-bold text-[#44546F]"
            >
              Title
            </Label>
            <Input
              id={`standard-cards-${itemLabel}-${index}-title`}
              value={item.title}
              onChange={(event) => updateItem(index, 'title', event.target.value)}
              placeholder="e.g. Fast Installation"
              className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
            />
          </div>

          <div className="sm:col-span-2">
            <Label
              htmlFor={`standard-cards-${itemLabel}-${index}-description`}
              className="mb-1 block text-[10px] font-bold text-[#44546F]"
            >
              Description
            </Label>
            <Textarea
              id={`standard-cards-${itemLabel}-${index}-description`}
              value={item.description}
              onChange={(event) => updateItem(index, 'description', event.target.value)}
              placeholder="e.g. Set up in under 30 minutes."
              className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
            >
              Remove {itemLabel}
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
        + Add {itemLabel}
      </Button>

      {belowMinimum && (
        <p className="text-[10px] font-medium text-red-600">
          Add at least {minItems} {pluralLabel}. The public site ignores this section&apos;s content
          and falls back to defaults unless at least {minItems} are saved.
        </p>
      )}

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
