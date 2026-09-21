import type { StandardCardsJsonKey } from '../shared/components/standard-cards-editor';

export type WaterStandardCardSectionConfig = {
  itemLabel: string;
  jsonKey?: StandardCardsJsonKey;
  minItems?: number;
};

// BENEFITS (saatwater-fe's BenefitsSection.tsx) renders 4 hardcoded cards,
// each with an icon (fixed, frontend-owned — not editable content, matching
// the WASH convention where card icons are never CMS-managed), a title, and
// a description. Badge/title/description at the section level already map
// to the common Subtitle/Title/Description fields, so only the repeatable
// {title, description} cards need structured content here.
export const WATER_STANDARD_CARD_SECTIONS: Record<string, WaterStandardCardSectionConfig> = {
  BENEFITS: { itemLabel: 'Benefit' },
  // About page — Hero is rendered as a highlights grid (mirrors WASH's
  // about-hero); Core Value (renamed from "Why Choose Us"/ABOUT_WHY_CHOOSE)
  // as value cards; Solution as a simple overview-cards section, same shape
  // as Benefits.
  ABOUT_HERO: { itemLabel: 'Highlight' },
  ABOUT_CORE_VALUE: { itemLabel: 'Value' },
  ABOUT_SOLUTION: { itemLabel: 'Solution' },
  // Water Solutions page — one overview-cards section per solution area.
  // High-level structure only; the deeper, brand-specific content-type
  // editors for each area are a separate follow-up task.
  SOLUTIONS_HOUSEHOLD_FILTERS: { itemLabel: 'Filter' },
  SOLUTIONS_VENDING: { itemLabel: 'Solution' },
  SOLUTIONS_BUSINESS: { itemLabel: 'Solution' },
  SOLUTIONS_REPLACEMENT_FILTERS: { itemLabel: 'Filter' },
  SOLUTIONS_INSTALLATION_EDUCATION: { itemLabel: 'Topic' },
};

export function getWaterStandardCardSectionConfig(
  sectionKey: string,
): WaterStandardCardSectionConfig | undefined {
  return WATER_STANDARD_CARD_SECTIONS[sectionKey];
}
