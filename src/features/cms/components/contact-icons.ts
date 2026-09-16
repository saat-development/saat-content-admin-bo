export const CONTACT_ICONS = ['Phone', 'Mail', 'MapPin', 'Clock'] as const;
export type ContactIcon = (typeof CONTACT_ICONS)[number];

export const CONTACT_ICON_SELECT_ITEMS: Record<ContactIcon, string> = {
  Phone: 'Phone',
  Mail: 'Mail',
  MapPin: 'MapPin',
  Clock: 'Clock',
};

export function isKnownContactIcon(value: string): value is ContactIcon {
  return (CONTACT_ICONS as readonly string[]).includes(value);
}
