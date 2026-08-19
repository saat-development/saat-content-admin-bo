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
  createdAt: string;
  updatedAt: string;
};

export type CmsSectionStats = {
  total: number;
  draft: number;
  published: number;
  hidden: number;
  archived: number;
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

export type MediaAsset = {
  id: string;
  project: string;
  originalFilename: string;
  mediaType: string;
  publicUrl: string;
  altText: string | null;
  caption: string | null;
  createdAt: string;
};

export type MediaListApiResponse = {
  data: MediaAsset[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type AuditLogActor = {
  id: string;
  fullName: string;
  email: string;
};

export type AuditLogResponse = {
  id: string;
  actorUserId: string | null;
  actor: AuditLogActor | null;
  project: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  description: string | null;
  createdAt: string;
};

export type AuditLogsApiResponse = {
  data: AuditLogResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
