'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';

import { MediaPickerDialog } from '@/features/site-settings/components/media-picker-dialog';
import type { MediaAsset } from '@/features/media/types';
import { normalizeGalleryImages, type GalleryImage } from '../gallery-images';

export type { GalleryImage };

export type GalleryFields = {
  images: GalleryImage[];
};

const EMPTY_IMAGE: GalleryImage = { image: '', alt: '', title: '', description: '' };

type ParsedRoot = {
  fields: GalleryFields;
  rest: Record<string, unknown>;
};

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return { fields: { images: [] }, rest: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const fields: GalleryFields = { images: normalizeGalleryImages(parsed.images) };
    const rest = { ...parsed };
    delete rest.images;
    return { fields, rest };
  } catch {
    return { fields: { images: [] }, rest: {} };
  }
}

function isEmptyImage(image: GalleryImage): boolean {
  return (
    !image.image.trim() && !image.alt.trim() && !image.title.trim() && !image.description.trim()
  );
}

function isEmptyFields(fields: GalleryFields): boolean {
  return fields.images.length === 0;
}

function serialize(fields: GalleryFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

/** At least 1 image is required; any entry present must have its image and all required fields filled in, or it would render a broken tile on the public site. */
export function hasBlankGalleryImages(value: string): boolean {
  const { fields } = parseRoot(value);
  if (fields.images.length === 0) return false;

  return fields.images.some((image) => {
    if (isEmptyImage(image)) return true;
    return (
      !image.image.trim() || !image.alt.trim() || !image.title.trim() || !image.description.trim()
    );
  });
}

export function GalleryEditor({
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
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);

  function update(next: Partial<GalleryFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  function updateImage(index: number, next: Partial<GalleryImage>) {
    update({
      images: fields.images.map((image, i) => (i === index ? { ...image, ...next } : image)),
    });
  }

  function addImage() {
    update({ images: [...fields.images, { ...EMPTY_IMAGE }] });
  }

  function removeImage(index: number) {
    update({ images: fields.images.filter((_, i) => i !== index) });
  }

  function handleMediaSelected(media: MediaAsset) {
    if (pickerIndex === null) return;
    updateImage(pickerIndex, { image: media.publicUrl ?? '' });
    setPickerIndex(null);
  }

  return (
    <div className="space-y-3">
      {fields.images.length === 0 && (
        <p className="text-saat-muted text-[10px] leading-snug">
          No images yet. Add at least 1 to show the gallery on the public site.
        </p>
      )}

      {fields.images.map((image, index) => (
        <div
          key={index}
          className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
        >
          <p className="text-saat-ink text-[10px] font-bold sm:col-span-2">Image {index + 1}</p>

          <div className="sm:col-span-2">
            <Label
              htmlFor={`gallery-image-${index}-image`}
              className="mb-1 block text-[10px] font-bold text-[#44546F]"
            >
              Image
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id={`gallery-image-${index}-image`}
                value={image.image}
                onChange={(event) => updateImage(index, { image: event.target.value })}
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
          </div>

          <div>
            <Label
              htmlFor={`gallery-image-${index}-alt`}
              className="mb-1 block text-[10px] font-bold text-[#44546F]"
            >
              Alt Text
            </Label>
            <Input
              id={`gallery-image-${index}-alt`}
              value={image.alt}
              onChange={(event) => updateImage(index, { alt: event.target.value })}
              placeholder="e.g. Team installing a water vending machine"
              className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
            />
          </div>

          <div>
            <Label
              htmlFor={`gallery-image-${index}-title`}
              className="mb-1 block text-[10px] font-bold text-[#44546F]"
            >
              Overlay Title
            </Label>
            <Input
              id={`gallery-image-${index}-title`}
              value={image.title}
              onChange={(event) => updateImage(index, { title: event.target.value })}
              placeholder="e.g. Our Team"
              className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
            />
          </div>

          <div className="sm:col-span-2">
            <Label
              htmlFor={`gallery-image-${index}-description`}
              className="mb-1 block text-[10px] font-bold text-[#44546F]"
            >
              Overlay Description
            </Label>
            <Textarea
              id={`gallery-image-${index}-description`}
              value={image.description}
              onChange={(event) => updateImage(index, { description: event.target.value })}
              placeholder="e.g. Bringing clean water solutions to every community."
              className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => removeImage(index)}
              className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
            >
              Remove Image
            </button>
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={addImage}
        className="h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
      >
        + Add Image
      </Button>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}

      <MediaPickerDialog
        open={pickerIndex !== null}
        title="Select Gallery Image"
        defaultProject={PROJECTS[slug].code}
        onClose={() => setPickerIndex(null)}
        onSelect={handleMediaSelected}
      />
    </div>
  );
}
