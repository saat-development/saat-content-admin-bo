export const PROJECT_SLUGS = ['water', 'wash'] as const;

export type ProjectSlug = (typeof PROJECT_SLUGS)[number];

export type ProjectCode = 'WATER' | 'WASH';

export interface ProjectConfig {
  slug: ProjectSlug;
  code: ProjectCode;
  name: string;
  shortName: string;
}

export const PROJECT_CONFIG: Record<ProjectSlug, ProjectConfig> = {
  water: {
    slug: 'water',
    code: 'WATER',
    name: 'SAAT Water',
    shortName: 'Water',
  },

  wash: {
    slug: 'wash',
    code: 'WASH',
    name: 'SAAT Wash',
    shortName: 'Wash',
  },
};

export function isProjectSlug(value: string): value is ProjectSlug {
  return PROJECT_SLUGS.includes(value as ProjectSlug);
}

export function getProjectConfig(project: ProjectSlug): ProjectConfig {
  return PROJECT_CONFIG[project];
}
