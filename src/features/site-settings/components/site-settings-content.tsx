'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Check, ImagePlus, Loader2, RefreshCw, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';
import { cn } from '@/lib/utils';

import type { MediaAsset } from '@/features/media/types';

import { useSiteSettings, useUpdateSiteSettings } from '../hooks/use-site-settings';
import type {
  SiteSettings,
  SiteSettingsLanguage,
  SiteSettingsMedia,
  UpdateSiteSettingsInput,
} from '../types';
import { MediaPickerDialog } from './media-picker-dialog';

type FormValues = {
  brandName: string;
  contactEmail: string;
  contactPhone: string;
  addressText: string;
  facebook: string;
  telegram: string;
  tiktok: string;
  youtube: string;
  defaultLanguage: SiteSettingsLanguage;
  footerTextEn: string;
  footerTextKm: string;
  maintenanceMode: boolean;
};

const urlOrEmpty = z
  .string()
  .trim()
  .max(500, 'Must be 500 characters or fewer')
  .refine(
    (value) => value === '' || /^https?:\/\//i.test(value),
    'Must be a full URL starting with http:// or https://',
  );

const formSchema = z.object({
  brandName: z.string().trim().min(1, 'Website name is required').max(255),
  contactEmail: z
    .string()
    .trim()
    .max(255)
    .refine(
      (value) => value === '' || z.string().email().safeParse(value).success,
      'Must be a valid email address',
    ),
  contactPhone: z.string().trim().max(100, 'Must be 100 characters or fewer'),
  addressText: z.string().trim().max(2000, 'Must be 2000 characters or fewer'),
  facebook: urlOrEmpty,
  telegram: urlOrEmpty,
  tiktok: urlOrEmpty,
  youtube: urlOrEmpty,
  defaultLanguage: z.enum(['EN', 'KM']),
  footerTextEn: z.string().trim().max(2000, 'Must be 2000 characters or fewer'),
  footerTextKm: z.string().trim().max(2000, 'Must be 2000 characters or fewer'),
  maintenanceMode: z.boolean(),
});

const LANGUAGE_LABELS: Record<SiteSettingsLanguage, string> = {
  EN: 'English',
  KM: 'Khmer',
};

function toFormValues(settings: SiteSettings | null, fallbackBrandName: string): FormValues {
  return {
    brandName: settings?.brandName ?? fallbackBrandName,
    contactEmail: settings?.contactEmail ?? '',
    contactPhone: settings?.contactPhone ?? '',
    addressText: settings?.addressText ?? '',
    facebook: settings?.socialLinks.facebook ?? '',
    telegram: settings?.socialLinks.telegram ?? '',
    tiktok: settings?.socialLinks.tiktok ?? '',
    youtube: settings?.socialLinks.youtube ?? '',
    defaultLanguage: settings?.defaultLanguage ?? 'KM',
    footerTextEn: settings?.footerTextEn ?? settings?.footerText ?? '',
    footerTextKm: settings?.footerTextKm ?? '',
    maintenanceMode: settings?.maintenanceMode ?? false,
  };
}

function toMediaRef(media: MediaAsset): SiteSettingsMedia {
  return { id: media.id, publicUrl: media.publicUrl, originalFilename: media.originalFilename };
}

function mediaThumbSrc(media: SiteSettingsMedia): string | null {
  if (!media) return null;

  const rawUrl = media.publicUrl?.trim();
  if (!rawUrl) return null;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;

  const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');
  return `${baseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

function formatSavedAt(isoDate: string): string {
  const date = new Date(isoDate);
  return `${date.toLocaleDateString()} at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-[10px] font-medium text-red-600">{message}</p>;
}

function AssetPicker({
  label,
  media,
  onChangeClick,
}: {
  label: string;
  media: SiteSettingsMedia;
  onChangeClick: () => void;
}) {
  const thumbSrc = mediaThumbSrc(media);

  return (
    <div className="border-saat-border grid grid-cols-[58px_1fr_auto] items-center gap-2.5 rounded-[9px] border bg-[#FBFCFE] p-2.5">
      <div className="grid size-[58px] place-items-center overflow-hidden rounded-lg bg-[#EAF4F7] text-[#5F7A89]">
        {thumbSrc ? (
          // eslint-disable-next-line @next/next/no-img-element -- media URLs may come from arbitrary API hosts outside next/image's remote allowlist.
          <img src={thumbSrc} alt={label} className="size-full object-contain p-1.5" />
        ) : (
          <ImagePlus className="size-5" />
        )}
      </div>
      <div className="min-w-0">
        <strong className="block truncate text-[10px] text-[#344054]">
          {media ? media.originalFilename : `No ${label.toLowerCase()} selected`}
        </strong>
        <span className="text-saat-muted mt-1 block text-[9px]">
          {media ? 'From Media Library' : 'Choose an image from the Media Library'}
        </span>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={onChangeClick}>
        {media ? `Change ${label}` : `Set ${label}`}
      </Button>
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
        <h2 className="text-saat-ink text-lg font-semibold">Couldn&apos;t load site settings</h2>
        <p className="text-saat-muted text-sm">Check that the API is running and try again.</p>
        <Button variant="outline" onClick={onRetry}>
          <RefreshCw className="size-4" />
          Retry
        </Button>
      </div>
    </div>
  );
}

export function SiteSettingsContent({ slug }: { slug: ProjectSlug }) {
  const project = PROJECTS[slug];
  const { data: settings, isLoading, isError, refetch } = useSiteSettings(project.code);
  const updateSettings = useUpdateSiteSettings(project.code);

  const [logoMedia, setLogoMedia] = useState<SiteSettingsMedia>(null);
  const [faviconMedia, setFaviconMedia] = useState<SiteSettingsMedia>(null);
  const [pickerTarget, setPickerTarget] = useState<'logo' | 'favicon' | null>(null);
  const [confirmMaintenance, setConfirmMaintenance] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting, isDirty: isFormDirty, dirtyFields },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: toFormValues(null, project.label),
  });

  const originalLogoId = settings?.logoMediaId ?? null;
  const originalFaviconId = settings?.faviconMediaId ?? null;

  const syncedMediaIdsRef = useRef<{ logo: string | null; favicon: string | null }>({
    logo: null,
    favicon: null,
  });
  const mediaDirty =
    (logoMedia?.id ?? null) !== syncedMediaIdsRef.current.logo ||
    (faviconMedia?.id ?? null) !== syncedMediaIdsRef.current.favicon;
  const isDirty = isFormDirty || mediaDirty;

  const isDirtyRef = useRef(isDirty);
  useEffect(() => {
    isDirtyRef.current = isDirty;
  });

  useEffect(() => {
    if (settings === undefined) return;

    if (isDirtyRef.current) return;

    reset(toFormValues(settings, project.label));
    setLogoMedia(settings?.logoMedia ?? null);
    setFaviconMedia(settings?.faviconMedia ?? null);
    syncedMediaIdsRef.current = {
      logo: settings?.logoMediaId ?? null,
      favicon: settings?.faviconMediaId ?? null,
    };
  }, [settings, project.label, reset]);

  // React Hook Form's watch function is intentionally used for this render snapshot.
  // eslint-disable-next-line react-hooks/incompatible-library
  const values = watch();

  function discardChanges() {
    reset(toFormValues(settings ?? null, project.label));
    setLogoMedia(settings?.logoMedia ?? null);
    setFaviconMedia(settings?.faviconMedia ?? null);
    syncedMediaIdsRef.current = {
      logo: settings?.logoMediaId ?? null,
      favicon: settings?.faviconMediaId ?? null,
    };
  }

  function buildUpdatePayload(formValues: FormValues): UpdateSiteSettingsInput {
    const isCreating = !settings;
    const payload: UpdateSiteSettingsInput = {};

    if (isCreating || dirtyFields.brandName) {
      payload.brandName = formValues.brandName.trim();
    }
    if (isCreating || dirtyFields.contactEmail) {
      payload.contactEmail = formValues.contactEmail.trim() || null;
    }
    if (isCreating || dirtyFields.contactPhone) {
      payload.contactPhone = formValues.contactPhone.trim() || null;
    }
    if (isCreating || dirtyFields.addressText) {
      payload.addressText = formValues.addressText.trim() || null;
    }
    if (
      isCreating ||
      dirtyFields.facebook ||
      dirtyFields.telegram ||
      dirtyFields.tiktok ||
      dirtyFields.youtube
    ) {
      payload.socialLinks = {
        facebook: formValues.facebook.trim() || null,
        telegram: formValues.telegram.trim() || null,
        tiktok: formValues.tiktok.trim() || null,
        youtube: formValues.youtube.trim() || null,
      };
    }
    if (isCreating || dirtyFields.defaultLanguage) {
      payload.defaultLanguage = formValues.defaultLanguage;
    }
    if (isCreating || dirtyFields.footerTextEn) {
      payload.footerTextEn = formValues.footerTextEn.trim() || null;
    }
    if (isCreating || dirtyFields.footerTextKm) {
      payload.footerTextKm = formValues.footerTextKm.trim() || null;
    }
    if (isCreating || dirtyFields.maintenanceMode) {
      payload.maintenanceMode = formValues.maintenanceMode;
    }
    if (isCreating || (logoMedia?.id ?? null) !== originalLogoId) {
      payload.logoMediaId = logoMedia?.id ?? null;
    }
    if (isCreating || (faviconMedia?.id ?? null) !== originalFaviconId) {
      payload.faviconMediaId = faviconMedia?.id ?? null;
    }

    return payload;
  }

  async function onSubmit(formValues: FormValues) {
    try {
      const saved = await updateSettings.mutateAsync(buildUpdatePayload(formValues));

      reset(toFormValues(saved, project.label));
      setLogoMedia(saved.logoMedia);
      setFaviconMedia(saved.faviconMedia);
      syncedMediaIdsRef.current = {
        logo: saved.logoMediaId ?? null,
        favicon: saved.faviconMediaId ?? null,
      };
      toast.success('Site settings saved');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to save site settings. Please try again.';
      toast.error(message);
    }
  }

  function handleMaintenanceToggle(next: boolean) {
    if (next && !values.maintenanceMode) {
      setConfirmMaintenance(true);
      return;
    }

    setValue('maintenanceMode', next, { shouldDirty: true });
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="mb-1 h-8 w-56 animate-pulse rounded-md bg-slate-200/80" />
        <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[180px] animate-pulse rounded-[11px] bg-slate-200/60" />
            ))}
          </div>
          <div className="h-[220px] animate-pulse rounded-[11px] bg-slate-200/60" />
        </div>
      </div>
    );
  }

  if (isError) {
    return <ContentError onRetry={() => void refetch()} />;
  }

  const hasLogo = Boolean(logoMedia);
  const hasContactDetails = Boolean(values.contactEmail.trim() || values.contactPhone.trim());
  const isComplete = Boolean(values.brandName.trim()) && hasLogo && hasContactDetails;

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <header className="mb-5 flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-saat-ink text-[25px] font-semibold">Site Settings</h1>
            <span className="border-saat-border inline-flex items-center gap-1.5 rounded-full border bg-white px-2 py-1 text-xs">
              <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
              {project.label}
            </span>
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Manage public website branding, contact information and footer settings.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            className="h-10"
            onClick={discardChanges}
            disabled={!isDirty || isSubmitting}
          >
            Discard Changes
          </Button>
          <Button type="submit" className="h-10 gap-2" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            Save Settings
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <section className="space-y-4">
          <article className="border-saat-border rounded-[11px] border bg-white">
            <div className="border-b border-[#EDF0F4] px-[18px] py-4">
              <h3 className="text-saat-ink text-sm font-semibold">General Branding</h3>
              <p className="text-saat-muted mt-1 text-[10px]">
                Configure the public identity for the {project.label} website.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-[15px] p-[18px]">
              <div>
                <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                  Website Name <span className="text-red-600">*</span>
                </Label>
                <Input {...register('brandName')} className="h-10 border-[#CAD2DE] text-[11px]" />
                <FieldError message={errors.brandName?.message} />
              </div>

              <div>
                <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">Website Logo</Label>
                <AssetPicker
                  label="Logo"
                  media={logoMedia}
                  onChangeClick={() => setPickerTarget('logo')}
                />
              </div>

              <div>
                <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">Favicon</Label>
                <AssetPicker
                  label="Favicon"
                  media={faviconMedia}
                  onChangeClick={() => setPickerTarget('favicon')}
                />
              </div>
            </div>
          </article>

          <article className="border-saat-border rounded-[11px] border bg-white">
            <div className="border-b border-[#EDF0F4] px-[18px] py-4">
              <h3 className="text-saat-ink text-sm font-semibold">Contact Information</h3>
              <p className="text-saat-muted mt-1 text-[10px]">
                Public contact details shown on {project.label} pages and footer.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-[15px] p-[18px] sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">Contact Email</Label>
                <Input
                  {...register('contactEmail')}
                  className="h-10 border-[#CAD2DE] text-[11px]"
                />
                <FieldError message={errors.contactEmail?.message} />
              </div>
              <div>
                <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">Phone Number</Label>
                <Input
                  {...register('contactPhone')}
                  className="h-10 border-[#CAD2DE] text-[11px]"
                />
                <FieldError message={errors.contactPhone?.message} />
              </div>
              <div className="sm:col-span-2">
                <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                  General Address
                </Label>
                <Textarea
                  {...register('addressText')}
                  rows={2}
                  className="min-h-[70px] border-[#CAD2DE] text-[11px]"
                />
                <FieldError message={errors.addressText?.message} />
              </div>
            </div>
          </article>

          <article className="border-saat-border rounded-[11px] border bg-white">
            <div className="border-b border-[#EDF0F4] px-[18px] py-4">
              <h3 className="text-saat-ink text-sm font-semibold">Social Media Links</h3>
              <p className="text-saat-muted mt-1 text-[10px]">
                Public social links displayed by the {project.label} website.
              </p>
            </div>
            <div className="space-y-2.5 p-[18px]">
              {(
                [
                  ['facebook', 'Facebook'],
                  ['telegram', 'Telegram'],
                  ['tiktok', 'TikTok'],
                  ['youtube', 'YouTube'],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="grid grid-cols-[110px_1fr] items-start gap-2.5">
                  <span className="mt-2.5 text-[10px] font-semibold text-[#526176]">{label}</span>
                  <div>
                    <Input
                      {...register(field)}
                      placeholder="https://"
                      className="h-10 border-[#CAD2DE] text-[11px]"
                    />
                    <FieldError message={errors[field]?.message} />
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="border-saat-border rounded-[11px] border bg-white">
            <div className="border-b border-[#EDF0F4] px-[18px] py-4">
              <h3 className="text-saat-ink text-sm font-semibold">Footer</h3>
              <p className="text-saat-muted mt-1 text-[10px]">
                Configure the common footer content shown across the public website.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-[15px] p-[18px] sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                  Default Language
                </Label>
                <Controller
                  control={control}
                  name="defaultLanguage"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="text-saat-ink h-10 w-full rounded-lg border-[#CAD2DE] bg-white text-[11px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="start" alignItemWithTrigger={false}>
                        {(
                          Object.entries(LANGUAGE_LABELS) as Array<[SiteSettingsLanguage, string]>
                        ).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="sm:col-span-2">
                <Tabs defaultValue="EN">
                  <TabsList
                    variant="line"
                    className="border-saat-border mb-4 w-1 justify-start gap-1 border-b"
                  >
                    <TabsTrigger value="EN">
                      English{' '}
                      <span className="text-saat-muted ml-1 rounded bg-[#EDF2F7] px-1.5 py-0.5 text-[9px]">
                        EN
                      </span>
                    </TabsTrigger>
                    <TabsTrigger value="KM">
                      Khmer{' '}
                      <span className="text-saat-muted ml-1 rounded bg-[#EDF2F7] px-1.5 py-0.5 text-[9px]">
                        KM
                      </span>
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="EN">
                    <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                      Footer Text (English)
                    </Label>
                    <Textarea
                      {...register('footerTextEn')}
                      rows={3}
                      className="min-h-[90px] border-[#CAD2DE] text-[11px]"
                    />
                    <FieldError message={errors.footerTextEn?.message} />
                  </TabsContent>

                  <TabsContent value="KM">
                    <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                      Footer Text (Khmer)
                    </Label>
                    <Textarea
                      {...register('footerTextKm')}
                      rows={3}
                      className="min-h-[90px] border-[#CAD2DE] text-[11px]"
                    />
                    <FieldError message={errors.footerTextKm?.message} />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </article>

          <div className="border-saat-border flex flex-col items-start justify-between gap-3 rounded-[10px] border bg-white p-3.5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-[10px] text-[#667085]">
              <span className="size-[7px] rounded-full bg-[#23A36D]" />
              {settings
                ? `Settings last saved on ${formatSavedAt(settings.updatedAt)}`
                : 'These settings have not been saved yet.'}
            </div>
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={discardChanges}
                disabled={!isDirty || isSubmitting}
              >
                Discard Changes
              </Button>
              <Button type="submit" disabled={!isDirty || isSubmitting}>
                Save Settings
              </Button>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <article className="border-saat-border rounded-[11px] border bg-white">
            <div className="border-b border-[#EDF0F4] px-[18px] py-4">
              <h3 className="text-saat-ink text-sm font-semibold">Workspace Summary</h3>
            </div>
            <div className="p-[18px]">
              {[
                { label: 'Project', value: project.label },
                { label: 'Default Language', value: LANGUAGE_LABELS[values.defaultLanguage] },
                { label: 'Logo', value: hasLogo ? 'Configured' : 'Not configured' },
                {
                  label: 'Contact Details',
                  value: hasContactDetails ? 'Configured' : 'Not configured',
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 border-b border-[#EDF0F4] py-2.5 text-[10px] last:border-0"
                >
                  <span className="text-saat-muted">{row.label}</span>
                  <strong className="text-right text-[#344054]">{row.value}</strong>
                </div>
              ))}

              <div className="mt-3.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2 py-[5px] text-[9px] font-extrabold',
                    isComplete ? 'bg-[#EAF8F1] text-[#16865C]' : 'bg-gray-100 text-gray-500',
                  )}
                >
                  <span
                    className={cn(
                      'size-[7px] rounded-full',
                      isComplete ? 'bg-[#23A36D]' : 'bg-gray-400',
                    )}
                  />
                  {isComplete ? 'SETTINGS COMPLETE' : 'SETUP INCOMPLETE'}
                </span>
              </div>
            </div>
          </article>

          <article className="border-saat-border rounded-[11px] border bg-white">
            <div className="border-b border-[#EDF0F4] px-[18px] py-4">
              <h3 className="text-saat-ink text-sm font-semibold">Maintenance Mode</h3>
              <p className="text-saat-muted mt-1 text-[10px] leading-relaxed">
                Temporarily control public-site availability when supported by the frontend.
              </p>
            </div>
            <div className="p-[18px]">
              <div className="flex items-center justify-between gap-3.5">
                <div>
                  <strong className="block text-[10px]">Maintenance Mode</strong>
                  <span className="text-saat-muted mt-1 block text-[9px] leading-relaxed">
                    When enabled, the public site should show the configured maintenance experience
                    instead of normal content.
                  </span>
                </div>
                <Switch
                  checked={values.maintenanceMode}
                  onCheckedChange={handleMaintenanceToggle}
                />
              </div>

              <div className="mt-3.5 rounded-lg border border-[#F0D9A8] bg-[#FFF9EA] p-3 text-[9px] leading-relaxed text-[#6F5B24]">
                <strong className="mb-1 block text-[10px] text-[#654B08]">Use carefully</strong>
                Keep maintenance mode off during normal operation. Turning it on affects the{' '}
                {project.label} public website only.
              </div>
            </div>
          </article>

          <article className="border-saat-border rounded-[11px] border bg-white">
            <div className="border-b border-[#EDF0F4] px-[18px] py-4">
              <h3 className="text-saat-ink text-sm font-semibold">Brand Separation</h3>
            </div>
            <div className="p-[18px]">
              <div className="rounded-lg border border-[#DCE7F7] bg-[#F4F8FE] p-3 text-[9px] leading-relaxed text-[#526176]">
                <strong className="mb-1 block text-[10px] text-[#344054]">
                  {project.label} settings only
                </strong>
                These values belong to the {project.shortLabel} workspace. Switch projects to manage
                the other brand&apos;s settings separately.
              </div>
            </div>
          </article>
        </aside>
      </div>

      <MediaPickerDialog
        open={pickerTarget !== null}
        title={pickerTarget === 'favicon' ? 'Select Favicon' : 'Select Logo'}
        defaultProject={project.code}
        onClose={() => setPickerTarget(null)}
        onSelect={(media) => {
          const ref = toMediaRef(media);
          if (pickerTarget === 'favicon') {
            setFaviconMedia(ref);
          } else {
            setLogoMedia(ref);
          }
        }}
      />

      <Dialog
        open={confirmMaintenance}
        onOpenChange={(nextOpen) => !nextOpen && setConfirmMaintenance(false)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Enable maintenance mode?</DialogTitle>
            <DialogDescription>
              The {project.label} public website will show a maintenance experience instead of
              normal content once these settings are saved.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmMaintenance(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                setValue('maintenanceMode', true, { shouldDirty: true });
                setConfirmMaintenance(false);
              }}
            >
              Enable Maintenance Mode
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
