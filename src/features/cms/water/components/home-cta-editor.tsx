'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ProjectSlug } from '@/lib/projects';

import { SecondaryButtonFields } from '../../shared/components/cta-secondary-button-editor';

export type HomeCtaFields = {
  titleHighlight: string;
  secondaryButtonText: string;
  secondaryButtonUrl: string;
};

type ParsedRoot = {
  fields: HomeCtaFields;
  rest: Record<string, unknown>;
};

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      fields: { titleHighlight: '', secondaryButtonText: '', secondaryButtonUrl: '' },
      rest: {},
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const fields: HomeCtaFields = {
      titleHighlight: typeof parsed.titleHighlight === 'string' ? parsed.titleHighlight : '',
      secondaryButtonText:
        typeof parsed.secondaryButtonText === 'string' ? parsed.secondaryButtonText : '',
      secondaryButtonUrl:
        typeof parsed.secondaryButtonUrl === 'string' ? parsed.secondaryButtonUrl : '',
    };
    const rest = { ...parsed };
    delete rest.titleHighlight;
    delete rest.secondaryButtonText;
    delete rest.secondaryButtonUrl;
    return { fields, rest };
  } catch {
    return {
      fields: { titleHighlight: '', secondaryButtonText: '', secondaryButtonUrl: '' },
      rest: {},
    };
  }
}

function isEmptyFields(fields: HomeCtaFields): boolean {
  return (
    fields.titleHighlight.trim() === '' &&
    fields.secondaryButtonText.trim() === '' &&
    fields.secondaryButtonUrl.trim() === ''
  );
}

function serialize(fields: HomeCtaFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

export function HomeCtaEditor({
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

  function update(next: Partial<HomeCtaFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  return (
    <div className="space-y-5">
      <div>
        <Label
          htmlFor="home-cta-title-highlight"
          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
        >
          Title Highlight
        </Label>
        <Input
          id="home-cta-title-highlight"
          value={fields.titleHighlight}
          onChange={(event) => update({ titleHighlight: event.target.value })}
          placeholder="e.g. Get Started Today."
          className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
        />
        <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">
          The second, differently colored part of the heading (Title covers the first part).
        </span>
      </div>

      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Secondary Button</h4>
        <SecondaryButtonFields
          slug={slug}
          idPrefix="home-cta-secondary-button"
          secondaryButtonText={fields.secondaryButtonText}
          secondaryButtonUrl={fields.secondaryButtonUrl}
          onChange={update}
        />
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
