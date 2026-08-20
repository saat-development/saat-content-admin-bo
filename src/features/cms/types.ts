export type CmsSectionStatus = 'DRAFT' | 'PUBLISHED' | 'HIDDEN' | 'ARCHIVED';

export type CmsSection = {
  id: string;
  project: string;
  pageKey: string;
  sectionKey: string;
  sectionType: string;
  status: CmsSectionStatus;
  displayOrder: number;
  primaryMediaId: string | null;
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
