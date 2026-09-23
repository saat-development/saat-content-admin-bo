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

export type ContactInfoItem = {
  icon: string;
  title: string;
  value: string;
  description: string;
  href?: string;
  action?: string;
};

type ParsedRoot = {
  contactItems: ContactInfoItem[];
  rest: Record<string, unknown>;
};

function isContactInfoItem(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** True when the stored value is empty, or already `{ items: [...] }`. */
function isGuidedShape(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      Array.isArray((parsed as Record<string, unknown>).items)
    );
  } catch {
    return false;
  }
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) return { contactItems: [], rest: {} };

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const raw = parsed.items;
    const contactItems = Array.isArray(raw)
      ? raw.filter(isContactInfoItem).map((item) => ({
          icon: typeof item.icon === 'string' ? item.icon : '',
          title: typeof item.title === 'string' ? item.title : '',
          value: typeof item.value === 'string' ? item.value : '',
          description: typeof item.description === 'string' ? item.description : '',
          ...(typeof item.href === 'string' ? { href: item.href } : {}),
          ...(typeof item.action === 'string' ? { action: item.action } : {}),
        }))
      : [];
    const rest = { ...parsed };
    delete rest.items;
    return { contactItems, rest };
  } catch {
    return { contactItems: [], rest: {} };
  }
}

function serializeItems(contactItems: ContactInfoItem[], rest: Record<string, unknown>): string {
  if (contactItems.length === 0 && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, items: contactItems }, null, 2);
}

export function countIncompleteContactInfoItems(value: string, requireLinks = false): number {
  return parseRoot(value).contactItems.filter(
    (item) =>
      !item.title.trim() ||
      !item.value.trim() ||
      !item.description.trim() ||
      (requireLinks && (!item.href?.trim() || !item.action?.trim())),
  ).length;
}

export function ContactInfoEditor({
  showLinkFields = false,
  value,
  onChange,
  error,
}: {
  /** Water's contact-info cards are clickable links; WASH's are not, so it keeps the original 4-field shape by default. */
  showLinkFields?: boolean;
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

  const { contactItems, rest } = parseRoot(value);

  function updateItem(index: number, key: keyof ContactInfoItem, next: string) {
    onChange(
      serializeItems(
        contactItems.map((item, i) => (i === index ? { ...item, [key]: next } : item)),
        rest,
      ),
    );
  }

  function addItem() {
    const blank: ContactInfoItem = showLinkFields
      ? { icon: '', title: '', value: '', description: '', href: '', action: '' }
      : { icon: '', title: '', value: '', description: '' };
    onChange(serializeItems([...contactItems, blank], rest));
  }

  function removeItem(index: number) {
    onChange(
      serializeItems(
        contactItems.filter((_, i) => i !== index),
        rest,
      ),
    );
  }

  return (
    <div className="space-y-2.5">
      {contactItems.length === 0 && (
        <p className="text-saat-muted text-[10px] leading-snug">
          No contact items yet. Add at least one to show structured content for this section on the
          public site.
        </p>
      )}

      {contactItems.map((item, index) => {
        const iconIsKnown = isKnownContactIcon(item.icon);

        return (
          <div
            key={index}
            className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
          >
            <p className="text-saat-ink text-[10px] font-bold sm:col-span-2">
              Contact Item {index + 1}
            </p>

            <div>
              <Label
                htmlFor={`contact-info-${index}-icon`}
                className="mb-1 block text-[10px] font-bold text-[#44546F]"
              >
                Icon
              </Label>
              <Select
                value={iconIsKnown ? item.icon : ''}
                items={CONTACT_ICON_SELECT_ITEMS}
                onValueChange={(next) => {
                  if (next) updateItem(index, 'icon', next);
                }}
              >
                <SelectTrigger
                  id={`contact-info-${index}-icon`}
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
              {!iconIsKnown && item.icon && (
                <span className="mt-1 block text-[9px] leading-snug text-[#8A96A8]">
                  Legacy value &quot;{item.icon}&quot; isn&apos;t one of the supported icons —
                  it&apos;s kept as-is until you pick a replacement above.
                </span>
              )}
            </div>

            <div>
              <Label
                htmlFor={`contact-info-${index}-title`}
                className="mb-1 block text-[10px] font-bold text-[#44546F]"
              >
                Title
              </Label>
              <Input
                id={`contact-info-${index}-title`}
                value={item.title}
                onChange={(event) => updateItem(index, 'title', event.target.value)}
                placeholder="e.g. Call Us"
                className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
              />
            </div>

            <div>
              <Label
                htmlFor={`contact-info-${index}-value`}
                className="mb-1 block text-[10px] font-bold text-[#44546F]"
              >
                Value
              </Label>
              <Input
                id={`contact-info-${index}-value`}
                value={item.value}
                onChange={(event) => updateItem(index, 'value', event.target.value)}
                placeholder="e.g. +855 12 345 678"
                className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
              />
            </div>

            <div>
              <Label
                htmlFor={`contact-info-${index}-description`}
                className="mb-1 block text-[10px] font-bold text-[#44546F]"
              >
                Description
              </Label>
              <Textarea
                id={`contact-info-${index}-description`}
                value={item.description}
                onChange={(event) => updateItem(index, 'description', event.target.value)}
                placeholder="e.g. Mon-Sat, 8am-6pm"
                className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
              />
            </div>

            {showLinkFields && (
              <>
                <div>
                  <Label
                    htmlFor={`contact-info-${index}-href`}
                    className="mb-1 block text-[10px] font-bold text-[#44546F]"
                  >
                    Link
                  </Label>
                  <Input
                    id={`contact-info-${index}-href`}
                    value={item.href ?? ''}
                    onChange={(event) => updateItem(index, 'href', event.target.value)}
                    placeholder="e.g. tel:+85512345678, mailto:info@saatwater.com, or a maps URL"
                    className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                  />
                </div>

                <div>
                  <Label
                    htmlFor={`contact-info-${index}-action`}
                    className="mb-1 block text-[10px] font-bold text-[#44546F]"
                  >
                    Action Label
                  </Label>
                  <Input
                    id={`contact-info-${index}-action`}
                    value={item.action ?? ''}
                    onChange={(event) => updateItem(index, 'action', event.target.value)}
                    placeholder="e.g. Call Now"
                    className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={() => removeItem(index)}
                className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
              >
                Remove Contact Item
              </button>
            </div>
          </div>
        );
      })}

      <Button
        type="button"
        variant="outline"
        onClick={addItem}
        className="h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
      >
        + Add Contact Item
      </Button>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
