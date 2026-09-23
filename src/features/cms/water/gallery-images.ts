export type GalleryImage = {
  image: string;
  alt: string;
  title: string;
  description: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Legacy gallery data may still be a plain string array of image URLs (the
 * shape before the object-array rework). Normalize each string entry into
 * the new object shape instead of dropping it, so a legacy-shaped
 * contentJson renders the same visible result in both GalleryEditor and
 * cms-preview-content.tsx — a single source of truth so this can't
 * silently diverge between the two again.
 */
export function normalizeGalleryImages(value: unknown): GalleryImage[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item): GalleryImage | null => {
      if (typeof item === 'string') {
        return { image: item, alt: '', title: '', description: '' };
      }
      if (!isRecord(item)) return null;
      return {
        image: typeof item.image === 'string' ? item.image : '',
        alt: typeof item.alt === 'string' ? item.alt : '',
        title: typeof item.title === 'string' ? item.title : '',
        description: typeof item.description === 'string' ? item.description : '',
      };
    })
    .filter((item): item is GalleryImage => item !== null);
}
