export const GUIDED_WATER_GALLERY_SECTION_KEYS: ReadonlySet<string> = new Set(['ABOUT_GALLERY']);

export function isGuidedWaterGallerySection(sectionKey: string): boolean {
  return GUIDED_WATER_GALLERY_SECTION_KEYS.has(sectionKey);
}
