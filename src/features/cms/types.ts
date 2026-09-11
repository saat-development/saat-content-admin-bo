import type { ProjectCode } from '@/lib/projects';

export type CmsSectionStatus = 'DRAFT' | 'PUBLISHED' | 'HIDDEN' | 'ARCHIVED';

export type CmsSectionMedia = {
  id: string;
  publicUrl: string;
  originalFilename: string;
} | null;

export type CmsSection = {
  id: string;
  project: string;
  pageKey: string;
  sectionKey: string;
  sectionType: string;
  status: CmsSectionStatus;
  displayOrder: number;
  primaryMediaId: string | null;
  primaryMedia?: CmsSectionMedia;
  publishAt: string | null;
  unpublishAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CmsSectionsApiResponse = {
  data: CmsSection[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type CmsSectionStats = {
  total: number;
  published: number;
  draft: number;
  hidden: number;
  archived: number;
};

export type LanguageCode = 'EN' | 'KM';

export type CmsSectionCreatePayload = {
  project: ProjectCode;
  pageKey: string;
  sectionKey: string;
  sectionType: string;
  displayOrder?: number;
  primaryMediaId?: string;
};

export type CmsSectionTranslationInput = {
  title?: string | null;
  subtitle?: string | null;
  description?: string | null;
  contentJson?: Record<string, unknown> | null;
  buttonText?: string | null;
  buttonUrl?: string | null;
};

export type CmsSectionTranslation = {
  id: string;
  sectionId: string;
  language: LanguageCode;
  title: string | null;
  subtitle: string | null;
  description: string | null;
  contentJson: Record<string, unknown> | null;
  buttonText: string | null;
  buttonUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CmsSectionDetail = CmsSection & {
  translations?: CmsSectionTranslation[];
};

export type CmsSectionUpdatePayload = {
  pageKey?: string;
  sectionKey?: string;
  sectionType?: string;
  displayOrder?: number;
  status?: CmsSectionStatus;
  primaryMediaId?: string | null;
};

export type CmsSectionReorderItem = {
  id: string;
  displayOrder: number;
};

export type CmsSectioinReorderRayload = {
  project: ProjectCode;
  pageKey: string;
  items: CmsSectionReorderItem[];
};
