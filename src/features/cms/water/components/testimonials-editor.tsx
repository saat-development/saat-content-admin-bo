'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type Testimonial = {
  message: string;
  name: string;
  role: string;
};

export type TestimonialsFields = {
  title2: string;
  testimonials: Testimonial[];
};

type ParsedRoot = {
  fields: TestimonialsFields;
  rest: Record<string, unknown>;
};

function toTestimonial(value: unknown): Testimonial | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  return {
    message: typeof record.message === 'string' ? record.message : '',
    name: typeof record.name === 'string' ? record.name : '',
    role: typeof record.role === 'string' ? record.role : '',
  };
}

function toTestimonialArray(value: unknown): Testimonial[] {
  return Array.isArray(value)
    ? value.map(toTestimonial).filter((item): item is Testimonial => item !== null)
    : [];
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return { fields: { title2: '', testimonials: [] }, rest: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    // Legacy content saved this field under its old name, titleHighlight —
    // fall back to it when title2 is absent, so a stored heading isn't
    // silently blanked out the next time this section is saved.
    const legacyTitleHighlight =
      typeof parsed.titleHighlight === 'string' ? parsed.titleHighlight : '';
    const fields: TestimonialsFields = {
      title2: typeof parsed.title2 === 'string' ? parsed.title2 : legacyTitleHighlight,
      testimonials: toTestimonialArray(parsed.testimonials),
    };
    const rest = { ...parsed };
    delete rest.title2;
    delete rest.titleHighlight;
    delete rest.testimonials;
    return { fields, rest };
  } catch {
    return { fields: { title2: '', testimonials: [] }, rest: {} };
  }
}

function isEmptyFields(fields: TestimonialsFields): boolean {
  return fields.title2.trim() === '' && fields.testimonials.length === 0;
}

function serialize(fields: TestimonialsFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

export function countIncompleteTestimonials(value: string): number {
  return parseRoot(value).fields.testimonials.filter(
    (item) => !item.message.trim() || !item.name.trim() || !item.role.trim(),
  ).length;
}

export function TestimonialsEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { fields, rest } = parseRoot(value);

  function update(next: Partial<TestimonialsFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  function updateTestimonial(index: number, key: keyof Testimonial, next: string) {
    update({
      testimonials: fields.testimonials.map((item, i) =>
        i === index ? { ...item, [key]: next } : item,
      ),
    });
  }

  function addTestimonial() {
    update({ testimonials: [...fields.testimonials, { message: '', name: '', role: '' }] });
  }

  function removeTestimonial(index: number) {
    update({ testimonials: fields.testimonials.filter((_, i) => i !== index) });
  }

  return (
    <div className="space-y-5">
      <div>
        <Label
          htmlFor="testimonials-title-highlight"
          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
        >
          Title Highlight
        </Label>
        <Input
          id="testimonials-title-highlight"
          value={fields.title2}
          onChange={(event) => update({ title2: event.target.value })}
          placeholder="e.g. Trusted By Many."
          className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
        />
        <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">
          The second, differently colored part of the heading (Title covers the first part).
        </span>
      </div>

      <div>
        <h4 className="text-saat-ink mb-2 text-[11px] font-bold">Testimonials</h4>
        <div className="space-y-2.5">
          {fields.testimonials.length === 0 && (
            <p className="text-saat-muted text-[10px] leading-snug">No testimonials yet.</p>
          )}

          {fields.testimonials.map((item, index) => (
            <div
              key={index}
              className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
            >
              <p className="text-saat-ink text-[10px] font-bold sm:col-span-2">
                Testimonial {index + 1}
              </p>

              <div className="sm:col-span-2">
                <Label
                  htmlFor={`testimonial-${index}-message`}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  Message
                </Label>
                <Textarea
                  id={`testimonial-${index}-message`}
                  value={item.message}
                  onChange={(event) => updateTestimonial(index, 'message', event.target.value)}
                  placeholder="e.g. The best water solution we've used."
                  className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
                />
              </div>

              <div>
                <Label
                  htmlFor={`testimonial-${index}-name`}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  Name
                </Label>
                <Input
                  id={`testimonial-${index}-name`}
                  value={item.name}
                  onChange={(event) => updateTestimonial(index, 'name', event.target.value)}
                  placeholder="e.g. Sokha Chan"
                  className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                />
              </div>

              <div>
                <Label
                  htmlFor={`testimonial-${index}-role`}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  Role
                </Label>
                <Input
                  id={`testimonial-${index}-role`}
                  value={item.role}
                  onChange={(event) => updateTestimonial(index, 'role', event.target.value)}
                  placeholder="e.g. Shop Owner"
                  className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={() => removeTestimonial(index)}
                  className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
                >
                  Remove Testimonial
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addTestimonial}
          className="mt-2.5 h-8 rounded-lg border border-[#CBD3DE] bg-white px-3 text-[10px] font-bold text-[#344054]"
        >
          + Add Testimonial
        </button>
      </div>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
