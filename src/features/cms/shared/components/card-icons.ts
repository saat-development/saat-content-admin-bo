export const CARD_ICONS = [
  'Building2',
  'Lightbulb',
  'Users',
  'Award',
  'Globe',
  'Heart',
  'ShieldCheck',
  'Star',
  'Target',
  'Zap',
] as const;
export type CardIcon = (typeof CARD_ICONS)[number];

export const CARD_ICON_SELECT_ITEMS: Record<CardIcon, string> = Object.fromEntries(
  CARD_ICONS.map((icon) => [icon, icon]),
) as Record<CardIcon, string>;

export function isKnownCardIcon(value: string): value is CardIcon {
  return (CARD_ICONS as readonly string[]).includes(value);
}
