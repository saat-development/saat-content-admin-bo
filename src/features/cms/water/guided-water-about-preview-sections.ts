export const GUIDED_ABOUT_PREVIEW_SECTION_KEYS: ReadonlySet<string> = new Set(['home-about']);

export function isGuidedAboutPreviewSection(sectionKey: string): boolean {
  return GUIDED_ABOUT_PREVIEW_SECTION_KEYS.has(sectionKey);
}
