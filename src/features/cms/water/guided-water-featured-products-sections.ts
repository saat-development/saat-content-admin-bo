export const GUIDED_FEATURED_PRODUCTS_SECTION_KEYS: ReadonlySet<string> = new Set([
  'home-featured-products',
]);

export function isGuidedFeaturedProductsSection(sectionKey: string): boolean {
  return GUIDED_FEATURED_PRODUCTS_SECTION_KEYS.has(sectionKey);
}
