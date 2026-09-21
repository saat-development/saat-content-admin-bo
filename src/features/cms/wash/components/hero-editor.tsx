'use client';

import type { ProjectSlug } from '@/lib/projects';

import {
  isSecondaryButtonPairIncomplete,
  SecondaryButtonFields,
} from '../../shared/components/cta-secondary-button-editor';
import { ImageListEditor } from '../../shared/components/image-list-editor';
import { StringListEditor } from '../../shared/components/string-list-editor';

export type HeroFields = {
  images: string[];
  trustItems: string[];
  secondaryButtonText: string;
  secondaryButtonUrl: string;
};

type ParsedRoot = {
  fields: HeroFields;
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
    return {
      fields: { images: [], trustItems: [], secondaryButtonText: '', secondaryButtonUrl: '' },
      rest: {},
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const fields: HeroFields = {
      images: toStringArray(parsed.images),
      trustItems: toStringArray(parsed.trustItems),
      secondaryButtonText:
        typeof parsed.secondaryButtonText === 'string' ? parsed.secondaryButtonText : '',
      secondaryButtonUrl:
        typeof parsed.secondaryButtonUrl === 'string' ? parsed.secondaryButtonUrl : '',
    };
    const rest = { ...parsed };
    delete rest.images;
    delete rest.trustItems;
    delete rest.secondaryButtonText;
    delete rest.secondaryButtonUrl;
    return { fields, rest };
  } catch {
    return {
      fields: { images: [], trustItems: [], secondaryButtonText: '', secondaryButtonUrl: '' },
      rest: {},
    };
  }
}

function isEmptyFields(fields: HeroFields): boolean {
  return (
    fields.images.length === 0 &&
    fields.trustItems.length === 0 &&
    fields.secondaryButtonText.trim() === '' &&
    fields.secondaryButtonUrl.trim() === ''
  );
}

function serialize(fields: HeroFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

export function hasBlankHeroImages(value: string): boolean {
  return parseRoot(value).fields.images.some((item) => item.trim() === '');
}

export function hasBlankHeroTrustItems(value: string): boolean {
  return parseRoot(value).fields.trustItems.some((item) => item.trim() === '');
}

export function isHeroSecondaryButtonIncomplete(value: string): boolean {
  const { secondaryButtonText, secondaryButtonUrl } = parseRoot(value).fields;
  return isSecondaryButtonPairIncomplete(secondaryButtonText, secondaryButtonUrl);
}

export function HeroEditor({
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

  function update(next: Partial<HeroFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  return (
    <div className="space-y-5">
      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Hero Images</h4>
        <ImageListEditor
          idPrefix="hero-image"
          slug={slug}
          itemLabel="Image"
          items={fields.images}
          onChange={(images) => update({ images })}
        />
      </div>

      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Trust Items</h4>
        <StringListEditor
          idPrefix="hero-trust-item"
          itemLabel="Trust Item"
          items={fields.trustItems}
          onChange={(trustItems) => update({ trustItems })}
          placeholder="e.g. Industrial-grade machines"
        />
      </div>

      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Secondary Button</h4>
        <SecondaryButtonFields
          slug={slug}
          idPrefix="hero-secondary-button"
          secondaryButtonText={fields.secondaryButtonText}
          secondaryButtonUrl={fields.secondaryButtonUrl}
          onChange={update}
        />
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
