'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type HowItWorksItem = {
  title: string;
  description: string;
};

export type HowItWorksFields = {
  titleHighlight: string;
  items: HowItWorksItem[];
};

type ParsedRoot = {
  fields: HowItWorksFields;
  rest: Record<string, unknown>;
};

function toStep(value: unknown): HowItWorksItem {
  if (typeof value !== 'object' || value === null) {
    return { title: '', description: '' };
  }
  const record = value as Record<string, unknown>;
  return {
    title: typeof record.title === 'string' ? record.title : '',
    description: typeof record.description === 'string' ? record.description : '',
  };
}

/** A freely-lengthed list — no minimum or maximum step count. */
function toSteps(value: unknown): HowItWorksItem[] {
  return Array.isArray(value) ? value.map(toStep) : [];
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return { fields: { titleHighlight: '', items: [] }, rest: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    // Legacy content saved this field under its old name, steps — fall back
    // to it when items is absent, so stored step content isn't silently
    // blanked out the next time this section is saved.
    const fields: HowItWorksFields = {
      titleHighlight: typeof parsed.titleHighlight === 'string' ? parsed.titleHighlight : '',
      items: toSteps(Array.isArray(parsed.items) ? parsed.items : parsed.steps),
    };
    const rest = { ...parsed };
    delete rest.titleHighlight;
    delete rest.items;
    delete rest.steps;
    return { fields, rest };
  } catch {
    return { fields: { titleHighlight: '', items: [] }, rest: {} };
  }
}

function isEmptyFields(fields: HowItWorksFields): boolean {
  return fields.titleHighlight.trim() === '' && fields.items.length === 0;
}

function serialize(fields: HowItWorksFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

/**
 * Steps are a freely-lengthed, optional list — no minimum or maximum count.
 * A saved section can have zero steps; the only rule is that any step row
 * that does exist needs both a title and a description.
 */
export function hasIncompleteHowItWorksItems(value: string): boolean {
  return parseRoot(value).fields.items.some(
    (step) => !step.title.trim() || !step.description.trim(),
  );
}

/**
 * saatwater-fe's heading splits into two differently-styled segments
 * (`t.home.simpleProcess.title` + `.title2`). The common Title field only
 * covers the first segment, so the second one is tracked here — it has no
 * other home in the existing CMS field set.
 */
export function HowItWorksEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { fields, rest } = parseRoot(value);

  function update(next: Partial<HowItWorksFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  function updateStep(index: number, key: keyof HowItWorksItem, next: string) {
    update({
      items: fields.items.map((step, i) => (i === index ? { ...step, [key]: next } : step)),
    });
  }

  function addStep() {
    update({ items: [...fields.items, { title: '', description: '' }] });
  }

  function removeStep(index: number) {
    update({ items: fields.items.filter((_, i) => i !== index) });
  }

  return (
    <div className="space-y-5">
      <div>
        <Label
          htmlFor="how-it-works-title-highlight"
          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
        >
          Title Highlight
        </Label>
        <Input
          id="how-it-works-title-highlight"
          value={fields.titleHighlight}
          onChange={(event) => update({ titleHighlight: event.target.value })}
          placeholder="e.g. Better Water."
          className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
        />
        <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">
          The second, differently colored part of the heading (Title covers the first part).
        </span>
      </div>

      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Steps</h4>
        <div className="space-y-2.5">
          {fields.items.length === 0 && (
            <p className="text-saat-muted text-[10px] leading-snug">
              No steps yet. Add at least one to show structured content for this section on the
              public site.
            </p>
          )}

          {fields.items.map((step, index) => (
            <div
              key={index}
              className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
            >
              <p className="text-saat-ink text-[10px] font-bold sm:col-span-2">Step {index + 1}</p>

              <div>
                <Label
                  htmlFor={`how-it-works-step-${index}-title`}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  Title
                </Label>
                <Input
                  id={`how-it-works-step-${index}-title`}
                  value={step.title}
                  onChange={(event) => updateStep(index, 'title', event.target.value)}
                  placeholder="e.g. Choose Your Solution"
                  className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                />
              </div>

              <div className="sm:col-span-2">
                <Label
                  htmlFor={`how-it-works-step-${index}-description`}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  Description
                </Label>
                <Textarea
                  id={`how-it-works-step-${index}-description`}
                  value={step.description}
                  onChange={(event) => updateStep(index, 'description', event.target.value)}
                  placeholder="e.g. Select the water solution that best fits your needs."
                  className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={() => removeStep(index)}
                  className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
                >
                  Remove Step
                </button>
              </div>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={addStep}
          className="mt-2.5 h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
        >
          + Add Step
        </Button>

        <span className="mt-1.5 block text-[10px] leading-snug text-[#8A96A8]">
          Not limited to any fixed count — add as many as apply. Each step needs both a title and
          description to be complete.
        </span>
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
