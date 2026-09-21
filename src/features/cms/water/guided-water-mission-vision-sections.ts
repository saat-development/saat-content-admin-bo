export const GUIDED_WATER_MISSION_VISION_SECTION_KEYS: ReadonlySet<string> = new Set([
  'ABOUT_MISSION_VISION',
]);

export function isGuidedWaterMissionVisionSection(sectionKey: string): boolean {
  return GUIDED_WATER_MISSION_VISION_SECTION_KEYS.has(sectionKey);
}
