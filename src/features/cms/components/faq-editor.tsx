'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type FaqItem = { question: string; answer: string };

type ParsedRoot = {
  faqItems: FaqItem[];
  rest: Record<string, unknown>;
};

function isFaqItem(value: unknown): value is FaqItem {
  return typeof value === 'object' && value !== null;
}

/** True when the stored value is empty, or already `{ faqs: [...] }`. */
function isGuidedShape(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      Array.isArray((parsed as Record<string, unknown>).faqs)
    );
  } catch {
    return false;
  }
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) return { faqItems: [], rest: {} };

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const raw = parsed.faqs;
    const faqItems = Array.isArray(raw)
      ? raw.filter(isFaqItem).map((item) => ({
          question: typeof item.question === 'string' ? item.question : '',
          answer: typeof item.answer === 'string' ? item.answer : '',
        }))
      : [];
    const rest = { ...parsed };
    delete rest.faqs;
    return { faqItems, rest };
  } catch {
    return { faqItems: [], rest: {} };
  }
}

function serializeItems(faqItems: FaqItem[], rest: Record<string, unknown>): string {
  if (faqItems.length === 0 && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, faqs: faqItems }, null, 2);
}

export function countIncompleteFaqItems(value: string): number {
  return parseRoot(value).faqItems.filter((item) => !item.question.trim() || !item.answer.trim())
    .length;
}

export function FaqEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const useGuidedEditor = isGuidedShape(value);

  if (!useGuidedEditor) {
    return (
      <div>
        <Textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Optional structured content for this section, as JSON."
          className="text-saat-ink min-h-24 rounded-lg border-[#CAD2DE] bg-white font-mono text-[11px] leading-relaxed"
        />
        {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
        <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">
          The saved content isn&apos;t in the guided editor&apos;s format — edit the raw JSON here,
          or clear it to start over with the guided editor.
        </span>
      </div>
    );
  }

  const { faqItems, rest } = parseRoot(value);

  function updateItem(index: number, key: keyof FaqItem, next: string) {
    onChange(
      serializeItems(
        faqItems.map((item, i) => (i === index ? { ...item, [key]: next } : item)),
        rest,
      ),
    );
  }

  function addItem() {
    onChange(serializeItems([...faqItems, { question: '', answer: '' }], rest));
  }

  function removeItem(index: number) {
    onChange(
      serializeItems(
        faqItems.filter((_, i) => i !== index),
        rest,
      ),
    );
  }

  return (
    <div className="space-y-2.5">
      {faqItems.length === 0 && (
        <p className="text-saat-muted text-[10px] leading-snug">
          No questions yet. Add at least one to show structured content for this section on the
          public site.
        </p>
      )}

      {faqItems.map((item, index) => (
        <div
          key={index}
          className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3"
        >
          <p className="text-saat-ink text-[10px] font-bold">Question {index + 1}</p>

          <div>
            <Label
              htmlFor={`faq-editor-${index}-question`}
              className="mb-1 block text-[10px] font-bold text-[#44546F]"
            >
              Question
            </Label>
            <Input
              id={`faq-editor-${index}-question`}
              value={item.question}
              onChange={(event) => updateItem(index, 'question', event.target.value)}
              placeholder="e.g. How often should I replace the filter?"
              className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
            />
          </div>

          <div>
            <Label
              htmlFor={`faq-editor-${index}-answer`}
              className="mb-1 block text-[10px] font-bold text-[#44546F]"
            >
              Answer
            </Label>
            <Textarea
              id={`faq-editor-${index}-answer`}
              value={item.answer}
              onChange={(event) => updateItem(index, 'answer', event.target.value)}
              placeholder="e.g. Every 3 months under normal use."
              className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
            />
          </div>

          <div>
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
            >
              Remove Question
            </button>
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={addItem}
        className="h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
      >
        + Add Question
      </Button>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
