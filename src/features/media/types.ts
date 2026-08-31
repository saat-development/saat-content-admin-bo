export type MediaProjectCode = 'WATER' | 'WASH' | 'GENERAL';

export type MediaTypeValue = 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'OTHER';

export type MediaAsset = {
  id: string;
  project: MediaProjectCode;
  originalFilename: string;
  storageKey: string;
  publicUrl: string;
  mediaType: MediaTypeValue;
  mimeType: string;
  fileSizeBytes: string;
  width: number | null;
  height: number | null;
  altText: string | null;
  caption: string | null;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  usageCount: number;
};

export type MediaUsageReference = {
  id: string;
  project: string;
};

export type MediaUsage = {
  cmsSections: Array<
    MediaUsageReference & {
      pageKey: string;
      sectionKey: string;
    }
  >;
  siteSettings: Array<
    MediaUsageReference & {
      fields: string[];
    }
  >;
  seoSettings: Array<
    MediaUsageReference & {
      pagePath: string;
      language: string;
    }
  >;
  total: number;
};

export type MediaDetail = MediaAsset & {
  usage: MediaUsage;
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

export type MediaSummary = {
  total: number;
  images: number;
  documents: number;
  videos: number;
  others: number;
  inUse: number;
};

export type MediaListParams = {
  project?: string;
  mediaType?: string;
  search?: string;
  page?: number;
  limit?: number;
  usage?: string;
};

export type MediaUploadInput = {
  file: File;
  project?: string;
  altText?: string;
  caption?: string;
};

export type MediaUpdateInput = {
  project?: string;
  altText?: string | null;
  caption?: string | null;
};
