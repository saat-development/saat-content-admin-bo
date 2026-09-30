export type SiteSettingsLanguage = 'EN' | 'KM';

export type SocialLinks = {
  facebook?: string | null;
  telegram?: string | null;
  tiktok?: string | null;
  youtube?: string | null;
};

export type SiteSettingsMedia = {
  id: string;
  publicUrl: string;
  originalFilename: string;
} | null;

export type SiteSettings = {
  id: string;
  project: 'WATER' | 'WASH';
  brandName: string;
  logoMediaId: string | null;
  logoMedia: SiteSettingsMedia;
  faviconMediaId: string | null;
  faviconMedia: SiteSettingsMedia;
  contactEmail: string | null;
  contactPhone: string | null;
  addressText: string | null;
  socialLinks: SocialLinks;
  defaultLanguage: SiteSettingsLanguage;
  footerTextEn: string | null;
  footerTextKm: string | null;
  /** @deprecated Use footerTextEn instead. */
  footerText?: string | null;
  maintenanceMode: boolean;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UpdateSiteSettingsInput = Partial<{
  brandName: string;
  logoMediaId: string | null;
  faviconMediaId: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  addressText: string | null;
  socialLinks: SocialLinks;
  defaultLanguage: SiteSettingsLanguage;
  footerTextEn: string | null;
  footerTextKm: string | null;
  maintenanceMode: boolean;
}>;
