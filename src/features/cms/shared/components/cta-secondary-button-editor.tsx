'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ProjectSlug } from '@/lib/projects';

import { ButtonLinkField } from './button-link-field';

export type CtaSecondaryButtonValues = {
  secondaryButtonText: string;
  secondaryButtonUrl: string;
};

type ParsedRoot = {
  secondary: CtaSecondaryButtonValues;
  rest: Record<string, unknown>;
};

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return { secondary: { secondaryButtonText: '', secondaryButtonUrl: '' }, rest: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const secondaryButtonText =
      typeof parsed.secondaryButtonText === 'string' ? parsed.secondaryButtonText : '';
    const secondaryButtonUrl =
      typeof parsed.secondaryButtonUrl === 'string' ? parsed.secondaryButtonUrl : '';
    const rest = { ...parsed };
    delete rest.secondaryButtonText;
    delete rest.secondaryButtonUrl;
    return { secondary: { secondaryButtonText, secondaryButtonUrl }, rest };
  } catch {
    return { secondary: { secondaryButtonText: '', secondaryButtonUrl: '' }, rest: {} };
  }
}

function serialize(secondary: CtaSecondaryButtonValues, rest: Record<string, unknown>): string {
  const hasSecondary =
    secondary.secondaryButtonText.trim() !== '' || secondary.secondaryButtonUrl.trim() !== '';

  if (!hasSecondary && Object.keys(rest).length === 0) return '';
  if (!hasSecondary) return JSON.stringify(rest, null, 2);
  return JSON.stringify({ ...rest, ...secondary }, null, 2);
}

export function isSecondaryButtonPairIncomplete(text: string, url: string): boolean {
  return Boolean(text.trim()) !== Boolean(url.trim());
}

export function isSecondaryButtonIncomplete(value: string): boolean {
  const { secondaryButtonText, secondaryButtonUrl } = parseRoot(value).secondary;
  return isSecondaryButtonPairIncomplete(secondaryButtonText, secondaryButtonUrl);
}

export function SecondaryButtonFields({
  slug,
  idPrefix,
  secondaryButtonText,
  secondaryButtonUrl,
  onChange,
  error,
}: {
  slug: ProjectSlug;
  idPrefix: string;
  secondaryButtonText: string;
  secondaryButtonUrl: string;
  onChange: (next: Partial<CtaSecondaryButtonValues>) => void;
  error?: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <Label htmlFor={`${idPrefix}-text`} className="mb-1.5 text-[11px] font-bold text-[#44546F]">
          Button Text
        </Label>
        <Input
          id={`${idPrefix}-text`}
          value={secondaryButtonText}
          onChange={(event) => onChange({ secondaryButtonText: event.target.value })}
          placeholder="Example: Contact Us"
          className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
        />
      </div>

      <div>
        <Label htmlFor={`${idPrefix}-url`} className="mb-1.5 text-[11px] font-bold text-[#44546F]">
          Button URL
        </Label>
        <ButtonLinkField
          id={`${idPrefix}-url`}
          slug={slug}
          value={secondaryButtonUrl}
          onChange={(next) => onChange({ secondaryButtonUrl: next })}
        />
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600 sm:col-span-2">{error}</p>}
    </div>
  );
}

export function CtaSecondaryButtonEditor({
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
  const { secondary, rest } = parseRoot(value);

  function update(next: Partial<CtaSecondaryButtonValues>) {
    onChange(serialize({ ...secondary, ...next }, rest));
  }

  return (
    <SecondaryButtonFields
      slug={slug}
      idPrefix="cta-secondary-button"
      secondaryButtonText={secondary.secondaryButtonText}
      secondaryButtonUrl={secondary.secondaryButtonUrl}
      onChange={update}
      error={error}
    />
  );
}
