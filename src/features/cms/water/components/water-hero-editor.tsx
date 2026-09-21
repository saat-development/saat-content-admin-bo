'use client';

import type { ProjectSlug } from '@/lib/projects';

import {
  isSecondaryButtonPairIncomplete,
  SecondaryButtonFields,
} from '../../shared/components/cta-secondary-button-editor';
import { ImageListEditor } from '../../shared/components/image-list-editor';

export type WaterHeroStat = {
  title: string;
  description: string;
};

export type WaterHeroFields = {
  images: string[];
  stats: WaterHeroStat[];
  secondaryButtonText: string;
  secondaryButtonUrl: string;
};

type ParsedRoot = {
  fields: WaterHeroFields;
  rest: Record<string, unknown>;
};

const STAT_COUNT = 3;

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function toStat(value: unknown): WaterHeroStat {
  if (typeof value !== 'object' || value === null) {
    return { title: '', description: '' };
  }
  const record = value as Record<string, unknown>;
  return {
    title: typeof record.title === 'string' ? record.title : '',
    description: typeof record.description === 'string' ? record.description : '',
  };
}

function toFixedStats(value: unknown): WaterHeroStat[] {
  const source = Array.isArray(value) ? value.map(toStat) : [];
  const stats = source.slice(0, STAT_COUNT);
  while (stats.length < STAT_COUNT) {
    stats.push({ title: '', description: '' });
  }
  return stats;
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      fields: {
        images: [],
        stats: toFixedStats([]),
        secondaryButtonText: '',
        secondaryButtonUrl: '',
      },
      rest: {},
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const fields: WaterHeroFields = {
      images: toStringArray(parsed.images),
      stats: toFixedStats(parsed.stats),
      secondaryButtonText:
        typeof parsed.secondaryButtonText === 'string' ? parsed.secondaryButtonText : '',
      secondaryButtonUrl:
        typeof parsed.secondaryButtonUrl === 'string' ? parsed.secondaryButtonUrl : '',
    };
    const rest = { ...parsed };
    delete rest.images;
    delete rest.stats;
    delete rest.secondaryButtonText;
    delete rest.secondaryButtonUrl;
    return { fields, rest };
  } catch {
    return {
      fields: {
        images: [],
        stats: toFixedStats([]),
        secondaryButtonText: '',
        secondaryButtonUrl: '',
      },
      rest: {},
    };
  }
}

function isEmptyFields(fields: WaterHeroFields): boolean {
  return (
    fields.images.length === 0 &&
    fields.stats.every((stat) => stat.title.trim() === '' && stat.description.trim() === '') &&
    fields.secondaryButtonText.trim() === '' &&
    fields.secondaryButtonUrl.trim() === ''
  );
}

function serialize(fields: WaterHeroFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

export function hasBlankWaterHeroImages(value: string): boolean {
  return parseRoot(value).fields.images.some((item) => item.trim() === '');
}

/**
 * Stats are always exactly 3 fixed slots (the public site's stat strip is a
 * fixed 3-column layout, same rationale as HowItWorksEditor's fixed steps)
 * — so unlike a freely-lengthed list, a stat missing either half is always
 * incomplete, not just "partially filled".
 */
export function hasIncompleteWaterHeroStats(value: string): boolean {
  return parseRoot(value).fields.stats.some(
    (stat) => !stat.title.trim() || !stat.description.trim(),
  );
}

export function isWaterHeroSecondaryButtonIncomplete(value: string): boolean {
  const { secondaryButtonText, secondaryButtonUrl } = parseRoot(value).fields;
  return isSecondaryButtonPairIncomplete(secondaryButtonText, secondaryButtonUrl);
}

export function WaterHeroEditor({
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

  function update(next: Partial<WaterHeroFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  function updateStat(index: number, key: keyof WaterHeroStat, next: string) {
    update({
      stats: fields.stats.map((stat, i) => (i === index ? { ...stat, [key]: next } : stat)),
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Hero Images</h4>
        <ImageListEditor
          idPrefix="water-hero-image"
          slug={slug}
          itemLabel="Image"
          items={fields.images}
          onChange={(images) => update({ images })}
        />
      </div>

      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Stats</h4>
        <div className="space-y-2.5">
          {fields.stats.map((stat, index) => (
            <div
              key={index}
              className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
            >
              <p className="text-saat-ink text-[10px] font-bold sm:col-span-2">Stat {index + 1}</p>

              <div>
                <label
                  htmlFor={`water-hero-stat-${index}-title`}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  Title
                </label>
                <input
                  id={`water-hero-stat-${index}-title`}
                  value={stat.title}
                  onChange={(event) => updateStat(index, 'title', event.target.value)}
                  placeholder="e.g. Smart"
                  className="text-saat-ink h-9 w-full rounded-lg border border-[#CAD2DE] bg-white px-2.5 text-[11px]"
                />
              </div>

              <div>
                <label
                  htmlFor={`water-hero-stat-${index}-description`}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  Description
                </label>
                <input
                  id={`water-hero-stat-${index}-description`}
                  value={stat.description}
                  onChange={(event) => updateStat(index, 'description', event.target.value)}
                  placeholder="e.g. Technology"
                  className="text-saat-ink h-9 w-full rounded-lg border border-[#CAD2DE] bg-white px-2.5 text-[11px]"
                />
              </div>
            </div>
          ))}
        </div>
        <span className="mt-1.5 block text-[10px] leading-snug text-[#8A96A8]">
          Always exactly 3 stats — the public site&apos;s stat strip is a fixed 3-column layout.
        </span>
      </div>

      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Secondary Button</h4>
        <SecondaryButtonFields
          slug={slug}
          idPrefix="water-hero-secondary-button"
          secondaryButtonText={fields.secondaryButtonText}
          secondaryButtonUrl={fields.secondaryButtonUrl}
          onChange={update}
        />
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
