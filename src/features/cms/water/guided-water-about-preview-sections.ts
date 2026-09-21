export const GUIDED_ABOUT_PREVIEW_SECTION_KEYS: ReadonlySet<string> = new Set([
  'HOME_ABOUT_PREVIEW',
  'ABOUT_PURPOSE',
]);

export function isGuidedAboutPreviewSection(sectionKey: string): boolean {
  return GUIDED_ABOUT_PREVIEW_SECTION_KEYS.has(sectionKey);
}
