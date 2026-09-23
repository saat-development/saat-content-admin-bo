'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type ImpactStat = {
  value: string;
  label: string;
  description: string;
};

export type ImpactStatsFields = {
  title2: string;
  coverage: string;
  closing: string;
  stats: ImpactStat[];
};

type ParsedRoot = {
  fields: ImpactStatsFields;
  rest: Record<string, unknown>;
};

function toStat(value: unknown): ImpactStat | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  return {
    value: typeof record.value === 'string' ? record.value : '',
    label: typeof record.label === 'string' ? record.label : '',
    description: typeof record.description === 'string' ? record.description : '',
  };
}

function toStatArray(value: unknown): ImpactStat[] {
  return Array.isArray(value)
    ? value.map(toStat).filter((item): item is ImpactStat => item !== null)
    : [];
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      fields: { title2: '', coverage: '', closing: '', stats: [] },
      rest: {},
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    // Legacy content saved these fields under their old names —
    // titleHighlight/coverageText/closingText — fall back to them when the
    // new field is absent, so a stored value isn't silently blanked out the
    // next time this section is saved.
    const legacyTitleHighlight =
      typeof parsed.titleHighlight === 'string' ? parsed.titleHighlight : '';
    const legacyCoverageText = typeof parsed.coverageText === 'string' ? parsed.coverageText : '';
    const legacyClosingText = typeof parsed.closingText === 'string' ? parsed.closingText : '';
    const fields: ImpactStatsFields = {
      title2: typeof parsed.title2 === 'string' ? parsed.title2 : legacyTitleHighlight,
      coverage: typeof parsed.coverage === 'string' ? parsed.coverage : legacyCoverageText,
      closing: typeof parsed.closing === 'string' ? parsed.closing : legacyClosingText,
      stats: toStatArray(parsed.stats),
    };
    const rest = { ...parsed };
    delete rest.title2;
    delete rest.titleHighlight;
    delete rest.coverage;
    delete rest.coverageText;
    delete rest.closing;
    delete rest.closingText;
    delete rest.stats;
    return { fields, rest };
  } catch {
    return {
      fields: { title2: '', coverage: '', closing: '', stats: [] },
      rest: {},
    };
  }
}

function isEmptyFields(fields: ImpactStatsFields): boolean {
  return (
    fields.title2.trim() === '' &&
    fields.coverage.trim() === '' &&
    fields.closing.trim() === '' &&
    fields.stats.length === 0
  );
}

function serialize(fields: ImpactStatsFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

export function countIncompleteImpactStats(value: string): number {
  return parseRoot(value).fields.stats.filter(
    (stat) => !stat.value.trim() || !stat.label.trim() || !stat.description.trim(),
  ).length;
}

export function ImpactStatsEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { fields, rest } = parseRoot(value);

  function update(next: Partial<ImpactStatsFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  function updateStat(index: number, key: keyof ImpactStat, next: string) {
    update({
      stats: fields.stats.map((stat, i) => (i === index ? { ...stat, [key]: next } : stat)),
    });
  }

  function addStat() {
    update({ stats: [...fields.stats, { value: '', label: '', description: '' }] });
  }

  function removeStat(index: number) {
    update({ stats: fields.stats.filter((_, i) => i !== index) });
  }

  return (
    <div className="space-y-5">
      <div>
        <Label
          htmlFor="impact-stats-title-highlight"
          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
        >
          Title Highlight
        </Label>
        <Input
          id="impact-stats-title-highlight"
          value={fields.title2}
          onChange={(event) => update({ title2: event.target.value })}
          placeholder="e.g. Sustainable Impact."
          className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
        />
        <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">
          The second, differently colored part of the heading (Title covers the first part).
        </span>
      </div>

      <div>
        <Label
          htmlFor="impact-stats-coverage-text"
          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
        >
          Coverage Text
        </Label>
        <Textarea
          id="impact-stats-coverage-text"
          value={fields.coverage}
          onChange={(event) => update({ coverage: event.target.value })}
          placeholder="e.g. Available in 3,000+ kiosks across 25 provinces nationwide."
          className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
        />
      </div>

      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Stats</h4>
        <div className="space-y-2.5">
          {fields.stats.length === 0 && (
            <p className="text-saat-muted text-[10px] leading-snug">No stats yet.</p>
          )}

          {fields.stats.map((stat, index) => (
            <div
              key={index}
              className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-3"
            >
              <p className="text-saat-ink text-[10px] font-bold sm:col-span-3">Stat {index + 1}</p>

              <div>
                <Label
                  htmlFor={`impact-stat-${index}-value`}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  Value
                </Label>
                <Input
                  id={`impact-stat-${index}-value`}
                  value={stat.value}
                  onChange={(event) => updateStat(index, 'value', event.target.value)}
                  placeholder="e.g. 100%"
                  className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                />
              </div>

              <div>
                <Label
                  htmlFor={`impact-stat-${index}-label`}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  Label
                </Label>
                <Input
                  id={`impact-stat-${index}-label`}
                  value={stat.label}
                  onChange={(event) => updateStat(index, 'label', event.target.value)}
                  placeholder="e.g. Positive Impact"
                  className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                />
              </div>

              <div>
                <Label
                  htmlFor={`impact-stat-${index}-description`}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  Description
                </Label>
                <Input
                  id={`impact-stat-${index}-description`}
                  value={stat.description}
                  onChange={(event) => updateStat(index, 'description', event.target.value)}
                  placeholder="e.g. On every kiosk installed"
                  className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                />
              </div>

              <div className="sm:col-span-3">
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

        <button
          type="button"
          onClick={addStat}
          className="mt-2.5 h-8 rounded-lg border border-[#CBD3DE] bg-white px-3 text-[10px] font-bold text-[#344054]"
        >
          + Add Stat
        </button>
      </div>

      <div>
        <Label
          htmlFor="impact-stats-closing-text"
          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
        >
          Closing Text
        </Label>
        <Textarea
          id="impact-stats-closing-text"
          value={fields.closing}
          onChange={(event) => update({ closing: event.target.value })}
          placeholder="e.g. Together, we're building a more sustainable future."
          className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
        />
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
