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

import {
  CARD_ICON_SELECT_ITEMS,
  CARD_ICONS,
  isKnownCardIcon,
} from '../../shared/components/card-icons';

export type WhoWeAreCard = {
  icon: string;
  title: string;
  description: string;
};

export type WhoWeAreFields = {
  // Title, Subtitle and the first description paragraph are the common
  // baseline fields (Title/Subtitle/Description) — descriptions[] holds
  // every paragraph after that, any length.
  descriptions: string[];
  cards: WhoWeAreCard[];
};

const EMPTY_FIELDS: WhoWeAreFields = { descriptions: [], cards: [] };

type ParsedRoot = {
  fields: WhoWeAreFields;
  rest: Record<string, unknown>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toCards(value: unknown): WhoWeAreCard[] {
  return Array.isArray(value)
    ? value.filter(isRecord).map((item) => ({
        icon: typeof item.icon === 'string' ? item.icon : '',
        title: typeof item.title === 'string' ? item.title : '',
        description: typeof item.description === 'string' ? item.description : '',
      }))
    : [];
}

function toDescriptions(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) return { fields: { ...EMPTY_FIELDS, cards: [] }, rest: {} };

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    // Legacy content saved these as two fixed fields, description2/
    // description3, instead of the descriptions[] array — fall back to
    // them (in order, skipping any that were never filled in) when
    // descriptions is absent, so stored paragraphs aren't silently
    // blanked out the next time this section is saved.
    const legacyDescriptions = [parsed.description2, parsed.description3].filter(
      (item): item is string => typeof item === 'string' && item.trim() !== '',
    );
    const fields: WhoWeAreFields = {
      descriptions: Array.isArray(parsed.descriptions)
        ? toDescriptions(parsed.descriptions)
        : legacyDescriptions,
      cards: toCards(parsed.cards),
    };
    const rest = { ...parsed };
    delete rest.descriptions;
    delete rest.description2;
    delete rest.description3;
    delete rest.cards;
    return { fields, rest };
  } catch {
    return { fields: { ...EMPTY_FIELDS, cards: [] }, rest: {} };
  }
}

function isEmptyFields(fields: WhoWeAreFields): boolean {
  return fields.descriptions.length === 0 && fields.cards.length === 0;
}

function serialize(fields: WhoWeAreFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

/** The real UI always renders exactly 3 description paragraphs and a 3-card grid (never more, never fewer) — a partially filled card is treated as incomplete, same as a missing/blank description entry once anything is set. */
export function isWhoWeAreIncomplete(value: string): boolean {
  const { fields } = parseRoot(value);
  if (isEmptyFields(fields)) return false;

  return (
    fields.descriptions.length === 0 ||
    fields.descriptions.some((description) => !description.trim()) ||
    fields.cards.length !== 3 ||
    fields.cards.some((card) => !card.icon.trim() || !card.title.trim() || !card.description.trim())
  );
}

export function WhoWeAreEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { fields, rest } = parseRoot(value);

  function update(next: Partial<WhoWeAreFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  function updateDescription(index: number, next: string) {
    update({
      descriptions: fields.descriptions.map((description, i) => (i === index ? next : description)),
    });
  }

  function addDescription() {
    update({ descriptions: [...fields.descriptions, ''] });
  }

  function removeDescription(index: number) {
    update({ descriptions: fields.descriptions.filter((_, i) => i !== index) });
  }

  function updateCard(index: number, next: Partial<WhoWeAreCard>) {
    update({
      cards: fields.cards.map((card, i) => (i === index ? { ...card, ...next } : card)),
    });
  }

  function addCard() {
    if (fields.cards.length >= 3) return;
    update({ cards: [...fields.cards, { icon: '', title: '', description: '' }] });
  }

  function removeCard(index: number) {
    update({ cards: fields.cards.filter((_, i) => i !== index) });
  }

  return (
    <div className="space-y-5">
      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Descriptions</h4>
        <span className="mb-2 block text-[10px] leading-snug text-[#8A96A8]">
          The base Description field above covers the 1st paragraph.
        </span>
        <div className="space-y-2.5">
          {fields.descriptions.map((description, index) => (
            <div key={index}>
              <Label
                htmlFor={`who-we-are-description-${index}`}
                className="mb-1.5 text-[11px] font-bold text-[#44546F]"
              >
                Description (paragraph {index + 2})
              </Label>
              <Textarea
                id={`who-we-are-description-${index}`}
                value={description}
                onChange={(event) => updateDescription(index, event.target.value)}
                placeholder="e.g. Our mission is to make clean water accessible to every household."
                className="text-saat-ink min-h-20 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
              />
              <button
                type="button"
                onClick={() => removeDescription(index)}
                className="mt-1 text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
              >
                Remove Description
              </button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            onClick={addDescription}
            className="h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
          >
            + Add Description
          </Button>
        </div>
      </div>

      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Cards</h4>
        <div className="space-y-2.5">
          {fields.cards.length === 0 && (
            <p className="text-saat-muted text-[10px] leading-snug">
              No cards yet. Add 3 to show the card grid on the public site.
            </p>
          )}

          {fields.cards.map((card, index) => {
            const iconIsKnown = isKnownCardIcon(card.icon);

            return (
              <div
                key={index}
                className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
              >
                <p className="text-saat-ink text-[10px] font-bold sm:col-span-2">
                  Card {index + 1}
                </p>

                <div>
                  <Label
                    htmlFor={`who-we-are-card-${index}-icon`}
                    className="mb-1 block text-[10px] font-bold text-[#44546F]"
                  >
                    Icon
                  </Label>
                  <Select
                    value={iconIsKnown ? card.icon : ''}
                    items={CARD_ICON_SELECT_ITEMS}
                    onValueChange={(next) => {
                      if (next) updateCard(index, { icon: next });
                    }}
                  >
                    <SelectTrigger
                      id={`who-we-are-card-${index}-icon`}
                      className="text-saat-ink h-9 w-full rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                    >
                      <SelectValue placeholder="Select icon" />
                    </SelectTrigger>
                    <SelectContent align="start" alignItemWithTrigger={false}>
                      {CARD_ICONS.map((icon) => (
                        <SelectItem key={icon} value={icon}>
                          {icon}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!iconIsKnown && card.icon && (
                    <span className="mt-1 block text-[9px] leading-snug text-[#8A96A8]">
                      Legacy value &quot;{card.icon}&quot; isn&apos;t one of the supported icons —
                      it&apos;s kept as-is until you pick a replacement above.
                    </span>
                  )}
                </div>

                <div>
                  <Label
                    htmlFor={`who-we-are-card-${index}-title`}
                    className="mb-1 block text-[10px] font-bold text-[#44546F]"
                  >
                    Title
                  </Label>
                  <Input
                    id={`who-we-are-card-${index}-title`}
                    value={card.title}
                    onChange={(event) => updateCard(index, { title: event.target.value })}
                    placeholder="e.g. Cambodia-Based"
                    className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <Label
                    htmlFor={`who-we-are-card-${index}-description`}
                    className="mb-1 block text-[10px] font-bold text-[#44546F]"
                  >
                    Description
                  </Label>
                  <Textarea
                    id={`who-we-are-card-${index}-description`}
                    value={card.description}
                    onChange={(event) => updateCard(index, { description: event.target.value })}
                    placeholder="e.g. Proudly built and operated in Cambodia."
                    className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
                  />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => removeCard(index)}
                    className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
                  >
                    Remove Card
                  </button>
                </div>
              </div>
            );
          })}

          {fields.cards.length < 3 && (
            <Button
              type="button"
              variant="outline"
              onClick={addCard}
              className="h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
            >
              + Add Card
            </Button>
          )}
        </div>
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
