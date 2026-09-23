'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type MissionVisionFields = {
  mission: string;
  missionTitle: string;
  missionLabel: string;
  vision: string;
  visionTitle: string;
  visionLabel: string;
};

const EMPTY_FIELDS: MissionVisionFields = {
  mission: '',
  missionTitle: '',
  missionLabel: '',
  vision: '',
  visionTitle: '',
  visionLabel: '',
};

type ParsedRoot = {
  fields: MissionVisionFields;
  rest: Record<string, unknown>;
};

function stringOr(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return { fields: { ...EMPTY_FIELDS }, rest: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const fields: MissionVisionFields = {
      mission: stringOr(parsed.mission),
      missionTitle: stringOr(parsed.missionTitle),
      missionLabel: stringOr(parsed.missionLabel),
      vision: stringOr(parsed.vision),
      visionTitle: stringOr(parsed.visionTitle),
      visionLabel: stringOr(parsed.visionLabel),
    };
    const rest = { ...parsed };
    for (const key of Object.keys(fields) as (keyof MissionVisionFields)[]) {
      delete rest[key];
    }
    return { fields, rest };
  } catch {
    return { fields: { ...EMPTY_FIELDS }, rest: {} };
  }
}

function isEmptyFields(fields: MissionVisionFields): boolean {
  return Object.values(fields).every((v) => v.trim() === '');
}

function serialize(fields: MissionVisionFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

/**
 * Both sides are always shown together (no add/remove), and the real UI
 * renders a label, a title, and body text for each — a saved section
 * missing any one of those six fields would render an incomplete/blank
 * column on the public site, so treat that as incomplete, not a valid
 * partial state.
 */
export function isMissionVisionIncomplete(value: string): boolean {
  const { fields } = parseRoot(value);
  return Object.values(fields).some((v) => v.trim() === '');
}

export function MissionVisionEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { fields, rest } = parseRoot(value);

  function update(next: Partial<MissionVisionFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  return (
    <div className="space-y-6">
      <div className="border-saat-border space-y-3 rounded-lg border bg-[#FAFBFC] p-3">
        <p className="text-saat-ink text-[10px] font-bold">Mission</p>

        <div>
          <Label
            htmlFor="mission-vision-mission-label"
            className="mb-1 block text-[10px] font-bold text-[#44546F]"
          >
            Mission Label
          </Label>
          <Input
            id="mission-vision-mission-label"
            value={fields.missionLabel}
            onChange={(event) => update({ missionLabel: event.target.value })}
            placeholder="e.g. MISSION"
            className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
          />
        </div>

        <div>
          <Label
            htmlFor="mission-vision-mission-title"
            className="mb-1 block text-[10px] font-bold text-[#44546F]"
          >
            Mission Title
          </Label>
          <Input
            id="mission-vision-mission-title"
            value={fields.missionTitle}
            onChange={(event) => update({ missionTitle: event.target.value })}
            placeholder="e.g. Eliminating Water Insecurity"
            className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
          />
        </div>

        <div>
          <Label
            htmlFor="mission-vision-mission"
            className="mb-1 block text-[10px] font-bold text-[#44546F]"
          >
            Mission Body
          </Label>
          <Textarea
            id="mission-vision-mission"
            value={fields.mission}
            onChange={(event) => update({ mission: event.target.value })}
            placeholder="e.g. To eliminate water insecurity in Cambodia through innovative, affordable, and sustainable water solutions."
            className="text-saat-ink min-h-24 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
          />
        </div>
      </div>

      <div className="border-saat-border space-y-3 rounded-lg border bg-[#FAFBFC] p-3">
        <p className="text-saat-ink text-[10px] font-bold">Vision</p>

        <div>
          <Label
            htmlFor="mission-vision-vision-label"
            className="mb-1 block text-[10px] font-bold text-[#44546F]"
          >
            Vision Label
          </Label>
          <Input
            id="mission-vision-vision-label"
            value={fields.visionLabel}
            onChange={(event) => update({ visionLabel: event.target.value })}
            placeholder="e.g. VISION"
            className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
          />
        </div>

        <div>
          <Label
            htmlFor="mission-vision-vision-title"
            className="mb-1 block text-[10px] font-bold text-[#44546F]"
          >
            Vision Title
          </Label>
          <Input
            id="mission-vision-vision-title"
            value={fields.visionTitle}
            onChange={(event) => update({ visionTitle: event.target.value })}
            placeholder="e.g. Clean Water For Every Household"
            className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
          />
        </div>

        <div>
          <Label
            htmlFor="mission-vision-vision"
            className="mb-1 block text-[10px] font-bold text-[#44546F]"
          >
            Vision Body
          </Label>
          <Textarea
            id="mission-vision-vision"
            value={fields.vision}
            onChange={(event) => update({ vision: event.target.value })}
            placeholder="e.g. A Cambodia where every household has access to clean, safe drinking water."
            className="text-saat-ink min-h-24 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
          />
        </div>
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
