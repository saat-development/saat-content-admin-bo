export const GUIDED_VENDING_LOCATOR_SECTION_KEYS: ReadonlySet<string> = new Set([
  'home-water-vending-map',
]);

export function isGuidedVendingLocatorSection(sectionKey: string): boolean {
  return GUIDED_VENDING_LOCATOR_SECTION_KEYS.has(sectionKey);
}
