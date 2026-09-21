export const TEXT_ONLY_SECTION_KEYS: ReadonlySet<string> = new Set([
  'about-who-we-are',
  'about-mission',
  'about-vision',
  'contact-hero',
  'contact-help',
]);

export function isTextOnlySection(sectionKey: string): boolean {
  return TEXT_ONLY_SECTION_KEYS.has(sectionKey);
}
