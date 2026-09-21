export const GUIDED_FEATURED_PRODUCTS_SECTION_KEYS: ReadonlySet<string> = new Set([
  'FEATURED_PRODUCTS',
]);

export function isGuidedFeaturedProductsSection(sectionKey: string): boolean {
  return GUIDED_FEATURED_PRODUCTS_SECTION_KEYS.has(sectionKey);
}
