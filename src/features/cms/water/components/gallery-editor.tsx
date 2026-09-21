'use client';

import type { ProjectSlug } from '@/lib/projects';

import { ImageListEditor } from '../../shared/components/image-list-editor';

export type GalleryFields = {
  images: string[];
};

type ParsedRoot = {
  fields: GalleryFields;
  rest: Record<string, unknown>;
};

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function parseRoot(value: string): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) {
    return { fields: { images: [] }, rest: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const fields: GalleryFields = { images: toStringArray(parsed.images) };
    const rest = { ...parsed };
    delete rest.images;
    return { fields, rest };
  } catch {
    return { fields: { images: [] }, rest: {} };
  }
}

function isEmptyFields(fields: GalleryFields): boolean {
  return fields.images.length === 0;
}

function serialize(fields: GalleryFields, rest: Record<string, unknown>): string {
  if (isEmptyFields(fields) && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, ...fields }, null, 2);
}

export function hasBlankGalleryImages(value: string): boolean {
  return parseRoot(value).fields.images.some((item) => item.trim() === '');
}

/**
 * A bare image list, same {images: string[]} convention as Hero/WaterHero —
 * this is a thin field-shape wrapper around the shared ImageListEditor, the
 * same pattern AboutPreviewEditor uses to wrap StringListEditor.
 */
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

  function update(next: Partial<GalleryFields>) {
    onChange(serialize({ ...fields, ...next }, rest));
  }

  return (
    <ImageListEditor
      idPrefix="about-gallery-image"
      slug={slug}
      itemLabel="Image"
      items={fields.images}
      onChange={(images) => update({ images })}
      error={error}
    />
  );
}
