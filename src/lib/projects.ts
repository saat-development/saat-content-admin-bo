export type ProjectSlug = 'water' | 'wash';
export type ProjectCode = 'WATER' | 'WASH';

export const PROJECTS: Record<
  ProjectSlug,
  { code: ProjectCode; label: string; shortLabel: string; accent: string }
> = {
  water: {
    code: 'WATER',
    label: 'SAAT Water',
    shortLabel: 'Water',
    accent: '#00B8D9',
  },
  wash: {
    code: 'WASH',
    label: 'SAAT Wash',
    shortLabel: 'Wash',
    accent: '#36B37E',
  },
};

export function resolveProjectSlug(
  value: string | string[] | undefined,
): ProjectSlug | null {
  let slug: string;

  if (Array.isArray(value)) {
    slug = value[0] ?? '';
  } else if (typeof value === 'string') {
    slug = value;
  } else {
    slug = '';
  }

  if (slug === 'water' || slug === 'wash') {
    return slug;
  }

  return null;
}
