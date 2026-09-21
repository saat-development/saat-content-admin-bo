'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function StringListEditor({
  idPrefix,
  itemLabel,
  items,
  onChange,
  placeholder,
  error,
}: {
  idPrefix: string;
  itemLabel: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  error?: string;
}) {
  function updateItem(index: number, next: string) {
    onChange(items.map((item, i) => (i === index ? next : item)));
  }

  function addItem() {
    onChange([...items, '']);
  }

  function removeItem(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-2.5">
      {items.length === 0 && (
        <p className="text-saat-muted text-[10px] leading-snug">
          No {itemLabel.toLowerCase()}s yet.
        </p>
      )}

      {items.map((item, index) => (
        <div key={index} className="flex items-start gap-2">
          <div className="flex-1">
            <Label
              htmlFor={`${idPrefix}-${index}`}
              className="mb-1 block text-[10px] font-bold text-[#44546F]"
            >
              {itemLabel} {index + 1}
            </Label>
            <Input
              id={`${idPrefix}-${index}`}
              value={item}
              onChange={(event) => updateItem(index, event.target.value)}
              placeholder={placeholder}
              className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
            />
          </div>
          <button
            type="button"
            onClick={() => removeItem(index)}
            className="mt-[26px] text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
          >
            Remove
          </button>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={addItem}
        className="h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
      >
        + Add {itemLabel}
      </Button>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
