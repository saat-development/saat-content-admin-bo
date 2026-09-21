export const GUIDED_TESTIMONIALS_SECTION_KEYS: ReadonlySet<string> = new Set(['TESTIMONIALS']);

export function isGuidedTestimonialsSection(sectionKey: string): boolean {
  return GUIDED_TESTIMONIALS_SECTION_KEYS.has(sectionKey);
}
