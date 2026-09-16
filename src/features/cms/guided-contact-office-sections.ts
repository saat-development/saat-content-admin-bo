export const GUIDED_CONTACT_OFFICE_SECTION_KEYS: ReadonlySet<string> = new Set(['contact-office']);

export function isGuidedContactOfficeSection(sectionKey: string): boolean {
  return GUIDED_CONTACT_OFFICE_SECTION_KEYS.has(sectionKey);
}
