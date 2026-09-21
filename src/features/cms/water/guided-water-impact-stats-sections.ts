export const GUIDED_IMPACT_STATS_SECTION_KEYS: ReadonlySet<string> = new Set(['IMPACT_STATS']);

export function isGuidedImpactStatsSection(sectionKey: string): boolean {
  return GUIDED_IMPACT_STATS_SECTION_KEYS.has(sectionKey);
}
