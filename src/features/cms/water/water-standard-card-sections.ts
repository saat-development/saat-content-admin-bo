import type { StandardCardsJsonKey } from '../shared/components/standard-cards-editor';

export type WaterStandardCardSectionConfig = {
  itemLabel: string;
  jsonKey?: StandardCardsJsonKey;
  minItems?: number;
  showLetterField?: boolean;
};

export const WATER_STANDARD_CARD_SECTIONS: Record<string, WaterStandardCardSectionConfig> = {
  'home-benefits': { itemLabel: 'Benefit' },

  'about-hero': { itemLabel: 'Highlight' },
  'about-core-value': { itemLabel: 'Value', showLetterField: true },
  'about-solution': { itemLabel: 'Solution' },
  'about-purpose': { itemLabel: 'Point' },
  'solutions-household-filters': { itemLabel: 'Filter' },
  'solutions-vending': { itemLabel: 'Solution' },
  'solutions-business': { itemLabel: 'Solution' },
  'solutions-replacement-filters': { itemLabel: 'Filter' },
  'solutions-installation-education': { itemLabel: 'Topic' },
};

export function getWaterStandardCardSectionConfig(
  sectionKey: string,
): WaterStandardCardSectionConfig | undefined {
  return WATER_STANDARD_CARD_SECTIONS[sectionKey];
}
