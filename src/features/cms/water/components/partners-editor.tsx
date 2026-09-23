'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';

import { MediaPickerDialog } from '@/features/site-settings/components/media-picker-dialog';
import type { MediaAsset } from '@/features/media/types';

export type Partner = {
  name: string;
  description: string;
  logoUrl: string;
};

export type PartnersFields = {
  title2: string;
  supportedBy: Partner[];
  strategicPartners: Partner[];
  closingText: string;
};

type ParsedRoot = {
  fields: PartnersFields;
  rest: Record<string, unknown>;
};

function toPartner(value: unknown): Partner | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  return {
    name: typeof record.name === 'string' ? record.name : '',
    description: typeof record.description === 'string' ? record.description : '',
    logoUrl: typeof record.logoUrl === 'string' ? record.logoUrl : '',
  };
}

function toPartnerArray(value: unknown): Partner[] {
  return Array.isArray(value)
    ? value.map(toPartner).filter((item): item is Partner => item !== null)
    : [];
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      fields: { title2: '', supportedBy: [], strategicPartners: [], closingText: '' },
      rest: {},
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    // Legacy content saved title2 under the old field name titleHighlight —
    // fall back to it when title2 is absent, so a stored heading isn't
    // silently blanked out the next time this section is saved.
    const legacyTitleHighlight =
      typeof parsed.titleHighlight === 'string' ? parsed.titleHighlight : '';
    const fields: PartnersFields = {
      title2: typeof parsed.title2 === 'string' ? parsed.title2 : legacyTitleHighlight,
      supportedBy: toPartnerArray(parsed.supportedBy),
      strategicPartners: toPartnerArray(parsed.strategicPartners),
      closingText: typeof parsed.closingText === 'string' ? parsed.closingText : '',
    };
    const rest = { ...parsed };
    delete rest.title2;
    delete rest.titleHighlight;
    delete rest.supportedBy;
    delete rest.strategicPartners;
    delete rest.closingText;
    return { fields, rest };
  } catch {
    return {
      fields: { title2: '', supportedBy: [], strategicPartners: [], closingText: '' },
      rest: {},
    };
  }
}

function isEmptyFields(fields: PartnersFields): boolean {
  return (
    fields.title2.trim() === '' &&
    fields.supportedBy.length === 0 &&
    fields.strategicPartners.length === 0 &&
    fields.closingText.trim() === ''
  );
}

function serialize(fields: PartnersFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

/**
 * A partner entry with no Name has nothing to display on the public site
 * (Name is the only field the site's logo grid actually anchors on) — so
 * any entry missing it is incomplete, whether or not Description/Logo URL
 * were filled in. Checks both groups.
 */
export function countIncompletePartners(value: string): number {
  const { fields } = parseRoot(value);
  return [...fields.supportedBy, ...fields.strategicPartners].filter(
    (partner) => !partner.name.trim(),
  ).length;
}

type PartnerGroupKey = 'supportedBy' | 'strategicPartners';

function PartnerGroupEditor({
  idPrefix,
  groupLabel,
  slug,
  partners,
  onChange,
}: {
  idPrefix: string;
  groupLabel: string;
  slug: ProjectSlug;
  partners: Partner[];
  onChange: (partners: Partner[]) => void;
}) {
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);

  function updatePartner(index: number, key: keyof Partner, next: string) {
    onChange(partners.map((partner, i) => (i === index ? { ...partner, [key]: next } : partner)));
  }

  function addPartner() {
    onChange([...partners, { name: '', description: '', logoUrl: '' }]);
  }

  function removePartner(index: number) {
    onChange(partners.filter((_, i) => i !== index));
  }

  function handleLogoSelected(media: MediaAsset) {
    if (pickerIndex === null) return;
    updatePartner(pickerIndex, 'logoUrl', media.publicUrl ?? '');
    setPickerIndex(null);
  }

  return (
    <div>
      <h4 className="text-saat-ink mb-2 text-[11px] font-bold">{groupLabel}</h4>
      <div className="space-y-2.5">
        {partners.length === 0 && (
          <p className="text-saat-muted text-[10px] leading-snug">No partners yet.</p>
        )}

        {partners.map((partner, index) => (
          <div
            key={index}
            className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
          >
            <p className="text-saat-ink text-[10px] font-bold sm:col-span-2">Partner {index + 1}</p>

            <div>
              <Label
                htmlFor={`${idPrefix}-${index}-name`}
                className="mb-1 block text-[10px] font-bold text-[#44546F]"
              >
                Name
              </Label>
              <Input
                id={`${idPrefix}-${index}-name`}
                value={partner.name}
                onChange={(event) => updatePartner(index, 'name', event.target.value)}
                placeholder="e.g. MAFF"
                className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
              />
            </div>

            <div>
              <Label
                htmlFor={`${idPrefix}-${index}-logo`}
                className="mb-1 block text-[10px] font-bold text-[#44546F]"
              >
                Logo URL
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id={`${idPrefix}-${index}-logo`}
                  value={partner.logoUrl}
                  onChange={(event) => updatePartner(index, 'logoUrl', event.target.value)}
                  placeholder="Choose from library, or paste an image URL"
                  className="text-saat-ink h-9 flex-1 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPickerIndex(index)}
                  className="h-9 shrink-0 border-[#CBD3DE] bg-white px-2.5 text-[10px] font-bold text-[#344054]"
                >
                  Choose
                </Button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <Label
                htmlFor={`${idPrefix}-${index}-description`}
                className="mb-1 block text-[10px] font-bold text-[#44546F]"
              >
                Description
              </Label>
              <Textarea
                id={`${idPrefix}-${index}-description`}
                value={partner.description}
                onChange={(event) => updatePartner(index, 'description', event.target.value)}
                placeholder="e.g. Ministry of Agriculture, Forestry and Fisheries"
                className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={() => removePartner(index)}
                className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
              >
                Remove Partner
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addPartner}
        className="mt-2.5 h-8 rounded-lg border border-[#CBD3DE] bg-white px-3 text-[10px] font-bold text-[#344054]"
      >
        + Add Partner
      </button>

      <MediaPickerDialog
        open={pickerIndex !== null}
        title="Select Logo"
        defaultProject={PROJECTS[slug].code}
        onClose={() => setPickerIndex(null)}
        onSelect={handleLogoSelected}
      />
    </div>
  );
}

export function PartnersEditor({
  slug,
  value,
  onChange,
  error,
}: {
  slug: ProjectSlug;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { fields, rest } = parseRoot(value);

  function update(next: Partial<PartnersFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  function updateGroup(key: PartnerGroupKey, partners: Partner[]) {
    update({ [key]: partners } as Partial<PartnersFields>);
  }

  return (
    <div className="space-y-5">
      <div>
        <Label
          htmlFor="partners-title-highlight"
          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
        >
          Title Highlight
        </Label>
        <Input
          id="partners-title-highlight"
          value={fields.title2}
          onChange={(event) => update({ title2: event.target.value })}
          placeholder="e.g. Our Partners."
          className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
        />
        <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">
          The second, differently colored part of the heading (Title covers the first part).
        </span>
      </div>

      <PartnerGroupEditor
        idPrefix="partners-supported-by"
        groupLabel="Supported By"
        slug={slug}
        partners={fields.supportedBy}
        onChange={(partners) => updateGroup('supportedBy', partners)}
      />

      <PartnerGroupEditor
        idPrefix="partners-strategic"
        groupLabel="Strategic Partners"
        slug={slug}
        partners={fields.strategicPartners}
        onChange={(partners) => updateGroup('strategicPartners', partners)}
      />

      <div>
        <Label
          htmlFor="partners-closing-text"
          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
        >
          Closing Text
        </Label>
        <Textarea
          id="partners-closing-text"
          value={fields.closingText}
          onChange={(event) => update({ closingText: event.target.value })}
          placeholder="e.g. Together with our partners, we're building a sustainable future."
          className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
        />
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
