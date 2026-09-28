'use client';

import { Button } from '@/components/ui/button';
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

/** A freely-lengthed list, unlike HowItWorksEditor's steps — no minimum or maximum count. */
function toStats(value: unknown): WaterHeroStat[] {
  return Array.isArray(value) ? value.map(toStat) : [];
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      fields: {
        images: [],
        stats: [],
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
      stats: toStats(parsed.stats),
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
        stats: [],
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
    fields.stats.length === 0 &&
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
 * Stats are a freely-lengthed, fully optional list for every WATER Hero
 * section (home-hero, about-hero, contact-hero, solutions-hero) — no
 * minimum or maximum count. A saved section can have zero stats; the only
 * rule is that any stat row that does exist needs both a title and a
 * description, so nothing half-filled reaches the public site.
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

  function addStat() {
    update({ stats: [...fields.stats, { title: '', description: '' }] });
  }

  function removeStat(index: number) {
    update({ stats: fields.stats.filter((_, i) => i !== index) });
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
          {fields.stats.length === 0 && (
            <p className="text-saat-muted text-[10px] leading-snug">
              No stats yet — optional, add one to show a stat strip for this section.
            </p>
          )}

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

              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={() => removeStat(index)}
                  className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
                >
                  Remove Stat
                </button>
              </div>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={addStat}
          className="mt-2.5 h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
        >
          + Add Stat
        </Button>

        <span className="mt-1.5 block text-[10px] leading-snug text-[#8A96A8]">
          Optional, and not limited to any fixed count — add as many as apply. Each stat needs both
          a title and description to be complete.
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
