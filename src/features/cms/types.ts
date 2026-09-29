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

export type CmsSectionWithTranslationsCreatePayload = CmsSectionCreatePayload & {
  translations?: Partial<Record<LanguageCode, CmsSectionTranslationInput>>;
};

export type CmsSectionSavePayload = {
  section: CmsSectionUpdatePayload;
  translations?: Partial<Record<LanguageCode, CmsSectionTranslationInput>>;
};

export type CmsSectionVersionCreator = {
  id: string;
  fullName: string;
  email: string;
} | null;

export type CmsSectionVersionListItem = {
  id: string;
  versionNumber: number;
  creator: CmsSectionVersionCreator;
  createdAt: string;
};

export type CmsSectionSnapshotTranslation = {
  language: LanguageCode;
  title: string | null;
  subtitle: string | null;
  description: string | null;
  contentJson: Record<string, unknown>;
  buttonText: string | null;
  buttonUrl: string | null;
};

export type CmsSectionSnapshot = {
  section: {
    sectionKey?: string;
    sectionType: string;
    displayOrder: number;
    status: CmsSectionStatus;
    primaryMediaId: string | null;
    /** Resolved by the version-detail endpoint only (never the list endpoint) — same shape as the live section's own resolved CmsSection['primaryMedia']. Still resolved (not null) for a soft-deleted media asset, for historical accuracy. */
    primaryMedia: CmsSectionMedia;
  };
  translations: CmsSectionSnapshotTranslation[];
};

export type CmsSectionVersionDetail = CmsSectionVersionListItem & {
  snapshot: CmsSectionSnapshot;
};

export type CmsSectionVersionsApiResponse = {
  data: CmsSectionVersionListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type RollbackCmsSectionPayload = {
  reason?: string;
};

export type RollbackCmsSectionResult = {
  rolledBack: boolean;
  reason?: 'no-change';
  preRollbackVersionNumber?: number;
  preRollbackVersionReused?: boolean;
  warnings: string[];
};
