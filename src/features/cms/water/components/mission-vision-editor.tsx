'use client';

import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type MissionVisionFields = {
  mission: string;
  vision: string;
};

type ParsedRoot = {
  fields: MissionVisionFields;
  rest: Record<string, unknown>;
};

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return { fields: { mission: '', vision: '' }, rest: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const fields: MissionVisionFields = {
      mission: typeof parsed.mission === 'string' ? parsed.mission : '',
      vision: typeof parsed.vision === 'string' ? parsed.vision : '',
    };
    const rest = { ...parsed };
    delete rest.mission;
    delete rest.vision;
    return { fields, rest };
  } catch {
    return { fields: { mission: '', vision: '' }, rest: {} };
  }
}

function isEmptyFields(fields: MissionVisionFields): boolean {
  return fields.mission.trim() === '' && fields.vision.trim() === '';
}

function serialize(fields: MissionVisionFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

/**
 * Both fields are always shown together (no add/remove) — a saved section
 * with only one of Mission/Vision filled would render one column blank on
 * the public site, so treat that as incomplete, not a valid partial state.
 */
export function isMissionVisionIncomplete(value: string): boolean {
  const { fields } = parseRoot(value);
  return fields.mission.trim() === '' || fields.vision.trim() === '';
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
    <div className="space-y-5">
      <div>
        <Label
          htmlFor="mission-vision-mission"
          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
        >
          Mission
        </Label>
        <Textarea
          id="mission-vision-mission"
          value={fields.mission}
          onChange={(event) => update({ mission: event.target.value })}
          placeholder="e.g. To eliminate water insecurity in Cambodia through innovative, affordable, and sustainable water solutions."
          className="text-saat-ink min-h-24 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
        />
      </div>

      <div>
        <Label
          htmlFor="mission-vision-vision"
          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
        >
          Vision
        </Label>
        <Textarea
          id="mission-vision-vision"
          value={fields.vision}
          onChange={(event) => update({ vision: event.target.value })}
          placeholder="e.g. A Cambodia where every household has access to clean, safe drinking water."
          className="text-saat-ink min-h-24 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
        />
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
