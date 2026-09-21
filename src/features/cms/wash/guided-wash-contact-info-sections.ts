export const GUIDED_CONTACT_INFO_SECTION_KEYS: ReadonlySet<string> = new Set(['contact-info']);

export function isGuidedContactInfoSection(sectionKey: string): boolean {
  return GUIDED_CONTACT_INFO_SECTION_KEYS.has(sectionKey);
}
