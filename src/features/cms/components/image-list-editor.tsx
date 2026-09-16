'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';

import { MediaPickerDialog } from '@/features/site-settings/components/media-picker-dialog';
import type { MediaAsset } from '@/features/media/types';

export function ImageListEditor({
  idPrefix,
  slug,
  itemLabel,
  items,
  onChange,
  error,
}: {
  idPrefix: string;
  slug: ProjectSlug;
  itemLabel: string;
  items: string[];
  onChange: (items: string[]) => void;
  error?: string;
}) {
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);

  function updateItem(index: number, next: string) {
    onChange(items.map((item, i) => (i === index ? next : item)));
  }

  function addItem() {
    onChange([...items, '']);
  }

  function removeItem(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  function handleMediaSelected(media: MediaAsset) {
    if (pickerIndex === null) return;
    updateItem(pickerIndex, media.publicUrl ?? '');
    setPickerIndex(null);
  }

  return (
    <div className="space-y-2.5">
      {items.length === 0 && (
        <p className="text-saat-muted text-[10px] leading-snug">
          No {itemLabel.toLowerCase()}s yet.
        </p>
      )}

      {items.map((item, index) => (
        <div key={index} className="border-saat-border rounded-lg border bg-[#FAFBFC] p-3">
          <Label
            htmlFor={`${idPrefix}-${index}`}
            className="mb-1 block text-[10px] font-bold text-[#44546F]"
          >
            {itemLabel} {index + 1}
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id={`${idPrefix}-${index}`}
              value={item}
              onChange={(event) => updateItem(index, event.target.value)}
              placeholder="Choose from library, or paste an image URL"
              className="text-saat-ink h-9 flex-1 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => setPickerIndex(index)}
              className="h-9 shrink-0 border-[#CBD3DE] bg-white px-2.5 text-[10px] font-bold text-[#344054]"
            >
              Choose
            </Button>
          </div>
          <button
            type="button"
            onClick={() => removeItem(index)}
            className="mt-1.5 text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
          >
            Remove Image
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

      <MediaPickerDialog
        open={pickerIndex !== null}
        title="Select Hero Image"
        defaultProject={PROJECTS[slug].code}
        onClose={() => setPickerIndex(null)}
        onSelect={handleMediaSelected}
      />
    </div>
  );
}
