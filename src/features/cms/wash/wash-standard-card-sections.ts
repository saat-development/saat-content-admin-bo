import type { StandardCardsJsonKey } from '../shared/components/standard-cards-editor';

export type StandardCardSectionConfig = {
  itemLabel: string;
  jsonKey?: StandardCardsJsonKey;
  minItems?: number;
};

export const STANDARD_CARD_SECTIONS: Record<string, StandardCardSectionConfig> = {
  'home-benefits': { itemLabel: 'Benefit' },
  'home-services': { itemLabel: 'Service' },
  'home-how-it-works': { itemLabel: 'Step' },
  'home-about': { itemLabel: 'Feature', jsonKey: 'features', minItems: 2 },
  'about-hero': { itemLabel: 'Highlight' },
  'about-why-choose': { itemLabel: 'Reason' },
  'about-eco': { itemLabel: 'Eco Item' },
};

export function getStandardCardSectionConfig(
  sectionKey: string,
): StandardCardSectionConfig | undefined {
  return STANDARD_CARD_SECTIONS[sectionKey];
}
