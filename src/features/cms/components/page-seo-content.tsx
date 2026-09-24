'use client';

import { useQuery } from '@tanstack/react-query';
import { Check, ImagePlus, Loader2, RefreshCw, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';

import { MediaPickerDialog } from '@/features/site-settings/components/media-picker-dialog';

import {
  fetchSeoSettings,
  type SeoSettings,
  updateSeoSettings,
  type UpdateSeoSettingsInput,
} from '../api/seo-settings-api';
import type { LanguageCode } from '../types';
import { WASH_PAGE_OPTIONS } from '../wash/wash-sections';
import { WATER_PAGE_OPTIONS } from '../water/water-sections';

type SeoFormValues = Omit<
  UpdateSeoSettingsInput,
  | 'slug'
  | 'metaTitle'
  | 'metaDescription'
  | 'openGraphTitle'
  | 'openGraphDescription'
  | 'canonicalUrl'
> & {
  slug: string;
  metaTitle: string;
  metaDescription: string;
  openGraphTitle: string;
  openGraphDescription: string;
  canonicalUrl: string;
};

type SelectedMedia = {
  id: string;
  publicUrl: string;
  originalFilename: string;
  altText?: string | null;
} | null;

const EMPTY_SEO_VALUES: SeoFormValues = {
  metaTitle: '',
  metaDescription: '',
  openGraphTitle: '',
  openGraphDescription: '',
  openGraphImageId: null,
  canonicalUrl: '',
  slug: '',
  robotsIndex: true,
  robotsFollow: true,
  includeInSitemap: true,
};

function toSeoFormValues(settings: SeoSettings | undefined): SeoFormValues {
  if (!settings) return { ...EMPTY_SEO_VALUES };

  return {
    metaTitle: settings.metaTitle ?? '',
    metaDescription: settings.metaDescription ?? '',
    openGraphTitle: settings.openGraphTitle ?? '',
    openGraphDescription: settings.openGraphDescription ?? '',
    openGraphImageId: settings.openGraphImageId,
    canonicalUrl: settings.canonicalUrl ?? '',
    slug: settings.slug ?? '',
    robotsIndex: settings.robotsIndex,
    robotsFollow: settings.robotsFollow,
    includeInSitemap: settings.includeInSitemap,
  };
}

function toSeoPayload(values: SeoFormValues): UpdateSeoSettingsInput {
  return {
    ...values,
    metaTitle: values.metaTitle.trim() || null,
    metaDescription: values.metaDescription.trim() || null,
    openGraphTitle: values.openGraphTitle.trim() || null,
    openGraphDescription: values.openGraphDescription.trim() || null,
    canonicalUrl: values.canonicalUrl.trim() || null,
    slug: values.slug.trim() || null,
  };
}

function mediaThumbSrc(media: SelectedMedia): string | null {
  const rawUrl = media?.publicUrl?.trim();
  if (!rawUrl) return null;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;

  const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');
  return `${baseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

function SeoTextField({
  id,
  label,
  value,
  onChange,
  multiline = false,
  disabled = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  disabled?: boolean;
}) {
  return (
    <div>
      <Label htmlFor={id} className="mb-1.5 text-[11px] font-bold text-[#44546F]">
        {label}
      </Label>
      {multiline ? (
        <Textarea
          id={id}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="text-saat-ink min-h-20 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
        />
      ) : (
        <input
          id={id}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="text-saat-ink h-10 w-full rounded-lg border border-[#CAD2DE] bg-white px-3 text-[11px] outline-none focus:ring-2 focus:ring-[#0052CC]/40"
        />
      )}
    </div>
  );
}

function SeoSwitch({
  label,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[#EDF0F4] px-3 py-2.5">
      <Label className="text-[11px] font-semibold text-[#44546F]">{label}</Label>
      <Switch
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}

function ContentError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <div className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <TriangleAlert className="size-5" />
        </div>
        <h2 className="text-saat-ink text-lg font-semibold">Couldn&apos;t load page SEO</h2>
        <p className="text-saat-muted text-sm">Check that the API is running and try again.</p>
        <Button variant="outline" onClick={onRetry}>
          <RefreshCw className="size-4" />
          Retry
        </Button>
      </div>
    </div>
  );
}

export function PageSeoContent({ slug }: { slug: ProjectSlug }) {
  const project = PROJECTS[slug];
  const pageOptions = slug === 'water' ? WATER_PAGE_OPTIONS : WASH_PAGE_OPTIONS;
  const [pageKey, setPageKey] = useState(Object.keys(pageOptions)[0] ?? 'Home');
  const [seoLanguage, setSeoLanguage] = useState<LanguageCode>('EN');
  const [seoValues, setSeoValues] = useState<SeoFormValues>({ ...EMPTY_SEO_VALUES });
  const [seoMedia, setSeoMedia] = useState<SelectedMedia>(null);
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [seoError, setSeoError] = useState<string | null>(null);
  const hydratedScopeRef = useRef<string | null>(null);
  const seoDirtyRef = useRef(false);
  const seoScope = `${project.code}:${pageKey}:${seoLanguage}`;

  const seoQuery = useQuery({
    queryKey: ['seo-settings', project.code, pageKey, seoLanguage],
    queryFn: () => fetchSeoSettings(project.code, pageKey, seoLanguage),
    retry: false,
  });

  useEffect(() => {
    if (!seoQuery.data) return;
    if (hydratedScopeRef.current === seoScope && seoDirtyRef.current) return;

    // The query response hydrates local state only for a new scope or clean draft.
    setSeoValues(toSeoFormValues(seoQuery.data));
    setSeoMedia(
      seoQuery.data.openGraphImageId && seoQuery.data.openGraphImageUrl
        ? {
            id: seoQuery.data.openGraphImageId,
            publicUrl: seoQuery.data.openGraphImageUrl,
            originalFilename: 'Open Graph image',
          }
        : null,
    );
    setSeoError(null);
    hydratedScopeRef.current = seoScope;
    seoDirtyRef.current = false;
  }, [seoQuery.data, seoScope]);

  function updateSeoValue<Key extends keyof SeoFormValues>(key: Key, value: SeoFormValues[Key]) {
    seoDirtyRef.current = true;
    setSeoValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSeoSave() {
    const savePageKey = pageKey;
    const saveLanguage = seoLanguage;
    setIsSaving(true);
    setSeoError(null);

    try {
      const updated = await updateSeoSettings(
        project.code,
        savePageKey,
        saveLanguage,
        toSeoPayload(seoValues),
      );
      if (pageKey === savePageKey && seoLanguage === saveLanguage) {
        seoDirtyRef.current = false;
        setSeoValues(toSeoFormValues(updated));
        setSeoMedia(
          updated.openGraphImageId && updated.openGraphImageUrl
            ? {
                id: updated.openGraphImageId,
                publicUrl: updated.openGraphImageUrl,
                originalFilename: 'Open Graph image',
              }
            : null,
        );
        void seoQuery.refetch();
      }
      toast.success('Page SEO updated successfully');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to save page SEO.';
      setSeoError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }

  if (seoQuery.isLoading) {
    return (
      <div className="space-y-4">
        <div className="mb-1 h-8 w-56 animate-pulse rounded-md bg-slate-200/80" />
        <div className="h-[560px] animate-pulse rounded-[11px] bg-slate-200/60" />
      </div>
    );
  }

  if (seoQuery.isError) {
    return <ContentError onRetry={() => void seoQuery.refetch()} />;
  }

  return (
    <>
      <header className="mb-5 flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-saat-ink text-[25px] font-semibold">Page SEO</h1>
            <span className="border-saat-border inline-flex items-center gap-1.5 rounded-full border bg-white px-2 py-1 text-xs">
              <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
              {project.label}
            </span>
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Manage shared search and social metadata for each public page.
          </p>
        </div>

        <Button
          type="button"
          className="h-10 gap-2"
          onClick={() => void handleSeoSave()}
          disabled={isSaving}
        >
          {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
          {isSaving ? 'Saving SEO...' : 'Save Page SEO'}
        </Button>
      </header>

      <section className="space-y-4">
        <article className="border-saat-border rounded-[11px] border bg-white">
          <div className="border-b border-[#EDF0F4] px-[18px] py-4">
            <h3 className="text-saat-ink text-sm font-semibold">Page and Language</h3>
            <p className="text-saat-muted mt-1 text-[10px]">
              Choose the shared page record and language you want to edit.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 p-[18px] sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">Page</Label>
              <Select
                value={pageKey}
                disabled={isSaving}
                onValueChange={(value) => value && setPageKey(value)}
              >
                <SelectTrigger className="h-10 border-[#CAD2DE] text-[11px]">
                  <SelectValue placeholder="Choose a page" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(pageOptions).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">Language</Label>
              <Tabs
                value={seoLanguage}
                onValueChange={(value) => setSeoLanguage(value as LanguageCode)}
              >
                <TabsList className="h-10">
                  <TabsTrigger value="EN" disabled={isSaving}>
                    English (EN)
                  </TabsTrigger>
                  <TabsTrigger value="KM" disabled={isSaving}>
                    Khmer (KM)
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </article>

        <article className="border-saat-border rounded-[11px] border bg-white">
          <div className="border-b border-[#EDF0F4] px-[18px] py-4">
            <h3 className="text-saat-ink text-sm font-semibold">Search Metadata</h3>
            <p className="text-saat-muted mt-1 text-[10px]">
              Configure how the {pageKey} page appears in search results and shared links.
            </p>
          </div>
          <div className="space-y-4 p-[18px]">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SeoTextField
                id="seo-meta-title"
                label="Meta Title"
                value={seoValues.metaTitle}
                onChange={(value) => updateSeoValue('metaTitle', value)}
                disabled={isSaving}
              />
              <SeoTextField
                id="seo-slug"
                label="Slug"
                value={seoValues.slug}
                onChange={(value) => updateSeoValue('slug', value)}
                disabled={isSaving}
              />
              <SeoTextField
                id="seo-meta-description"
                label="Meta Description"
                value={seoValues.metaDescription}
                onChange={(value) => updateSeoValue('metaDescription', value)}
                multiline
                disabled={isSaving}
              />
              <SeoTextField
                id="seo-canonical-url"
                label="Canonical URL"
                value={seoValues.canonicalUrl}
                onChange={(value) => updateSeoValue('canonicalUrl', value)}
                disabled={isSaving}
              />
              <SeoTextField
                id="seo-og-title"
                label="Open Graph Title"
                value={seoValues.openGraphTitle}
                onChange={(value) => updateSeoValue('openGraphTitle', value)}
                disabled={isSaving}
              />
              <SeoTextField
                id="seo-og-description"
                label="Open Graph Description"
                value={seoValues.openGraphDescription}
                onChange={(value) => updateSeoValue('openGraphDescription', value)}
                multiline
                disabled={isSaving}
              />
            </div>

            <div>
              <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                Open Graph Image
              </Label>
              <div className="flex items-center gap-3 rounded-lg border border-[#CAD2DE] bg-[#FAFBFC] p-2.5">
                <div className="size-14 shrink-0 overflow-hidden rounded-md bg-[#EEF4F7]">
                  {seoMedia && mediaThumbSrc(seoMedia) ? (
                    // eslint-disable-next-line @next/next/no-img-element -- media URLs are served by the configured API host.
                    <img
                      src={mediaThumbSrc(seoMedia)!}
                      alt={seoMedia.originalFilename}
                      className="size-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="m-auto mt-4 size-6 text-[#587185]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <strong className="block truncate text-[10px] text-[#344054]">
                    {seoMedia ? seoMedia.originalFilename : 'No image selected'}
                  </strong>
                  <span className="text-saat-muted mt-1 block text-[9px]">
                    {seoMedia ? 'From Media Library' : 'Choose an image from the Media Library'}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsMediaPickerOpen(true)}
                  disabled={isSaving}
                >
                  {seoMedia ? 'Change Image' : 'Choose Image'}
                </Button>
              </div>
              {seoMedia && (
                <button
                  type="button"
                  onClick={() => {
                    setSeoMedia(null);
                    updateSeoValue('openGraphImageId', null);
                  }}
                  disabled={isSaving}
                  className="mt-1.5 text-[9px] font-bold text-[#526176] underline underline-offset-2"
                >
                  Remove image
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[#EDF0F4] pt-4 sm:grid-cols-3">
              <SeoSwitch
                label="Allow Search Indexing"
                checked={seoValues.robotsIndex}
                onCheckedChange={(checked) => updateSeoValue('robotsIndex', checked)}
                disabled={isSaving}
              />
              <SeoSwitch
                label="Allow Following Links"
                checked={seoValues.robotsFollow}
                onCheckedChange={(checked) => updateSeoValue('robotsFollow', checked)}
                disabled={isSaving}
              />
              <SeoSwitch
                label="Include in Sitemap"
                checked={seoValues.includeInSitemap}
                onCheckedChange={(checked) => updateSeoValue('includeInSitemap', checked)}
                disabled={isSaving}
              />
            </div>

            {seoError && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {seoError}
              </p>
            )}
          </div>
        </article>
      </section>

      <MediaPickerDialog
        open={isMediaPickerOpen && !isSaving}
        title="Choose Open Graph Image"
        defaultProject={project.code}
        onClose={() => setIsMediaPickerOpen(false)}
        onSelect={(media) => {
          setSeoMedia(media);
          updateSeoValue('openGraphImageId', media.id);
        }}
      />
    </>
  );
}
