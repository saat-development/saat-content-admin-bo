'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Check, Eye, ImagePlus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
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

import type { MediaAsset } from '@/features/media/types';
import { MediaPickerDialog } from '@/features/site-settings/components/media-picker-dialog';

import { createCmsSection, fetchCmsSections, upsertCmsSectionTranslation } from '../api/cms-api';
import {
  createCmsSectionSchema,
  type CmsTranslationFormValues,
  type CreateCmsSectionFormValues,
} from '../schemas/create-cms-section-schema';
import { isGuidedCtaSection } from '../wash/guided-wash-cta-sections';
import type { LanguageCode, CmsSectionTranslationInput } from '../types';
import { getWashSectionsForPage, isWashPageKey, WASH_PAGE_OPTIONS } from '../wash/wash-sections';
import {
  getWaterSectionsForPage,
  isWaterPageKey,
  resolveCanonicalWaterSectionKey,
  WATER_PAGE_OPTIONS,
} from '../water/water-sections';
import { ButtonLinkField } from '../shared/components/button-link-field';
import { StructuredContentEditor } from '../shared/components/structured-content-editor';

const GENERIC_PAGE_OPTIONS: Record<string, string> = {
  Home: 'Home',
  About: 'About',
  FAQ: 'FAQ',
  Contact: 'Contact',
};

const SECTION_TYPE_OPTIONS = ['Hero', 'Introduction', 'About', 'Cards', 'FAQ', 'Contact', 'CTA'];

const EMPTY_TRANSLATION: CmsTranslationFormValues = {
  title: '',
  subtitle: '',
  description: '',
  buttonText: '',
  buttonUrl: '',
  contentJson: '',
};

function toTranslationInput(t: CmsTranslationFormValues): CmsSectionTranslationInput {
  const input: CmsSectionTranslationInput = {};

  if (t.title.trim() !== '') input.title = t.title.trim();
  if (t.subtitle.trim() !== '') input.subtitle = t.subtitle.trim();
  if (t.description.trim() !== '') input.description = t.description.trim();
  if (t.buttonText.trim() !== '') input.buttonText = t.buttonText.trim();
  if (t.buttonUrl.trim() !== '') input.buttonUrl = t.buttonUrl.trim();
  if (t.contentJson.trim() !== '') {
    input.contentJson = JSON.parse(t.contentJson) as Record<string, unknown>;
  }

  return input;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-[10px] font-medium text-red-600">{message}</p>;
}

function HelpText({ children }: { children: React.ReactNode }) {
  return <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">{children}</span>;
}

function mediaThumbSrc(media: MediaAsset): string | null {
  const rawUrl = media.publicUrl?.trim();
  if (!rawUrl) return null;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;

  const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');
  return `${baseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

export function CreateCmsSectionForm({ slug }: { slug: ProjectSlug }) {
  const router = useRouter();
  const project = PROJECTS[slug];
  const isWashProject = slug === 'wash';
  const isWaterProject = slug === 'water';
  const pageOptions = isWashProject
    ? WASH_PAGE_OPTIONS
    : isWaterProject
      ? WATER_PAGE_OPTIONS
      : GENERIC_PAGE_OPTIONS;
  const [serverError, setServerError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [primaryMedia, setPrimaryMedia] = useState<MediaAsset | null>(null);
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateCmsSectionFormValues>({
    resolver: zodResolver(createCmsSectionSchema(isWashProject, isWaterProject)),
    defaultValues: {
      page: 'Home',
      sectionType: '',
      sectionKey: '',
      displayOrder: 1,
      translations: {
        EN: { ...EMPTY_TRANSLATION },
        KM: { ...EMPTY_TRANSLATION },
      },
    },
  });

  const page = useWatch({ control, name: 'page' });
  const sectionType = useWatch({ control, name: 'sectionType' });
  const sectionKey = useWatch({ control, name: 'sectionKey' });
  const isCtaSection = isWashProject && isGuidedCtaSection(sectionKey);

  const sectionOptions = useMemo(() => {
    if (isWashProject) return getWashSectionsForPage(page);
    if (isWaterProject) return getWaterSectionsForPage(page);
    return [];
  }, [isWashProject, isWaterProject, page]);
  const hasGuidedSections = sectionOptions.length > 0;

  const { data: existingSectionsForPage } = useQuery({
    queryKey: ['cms-sections-for-page', project.code, page],
    queryFn: () => fetchCmsSections(project.code, { pageKey: page, limit: 100 }),
    enabled:
      hasGuidedSections &&
      ((isWashProject && isWashPageKey(page)) || (isWaterProject && isWaterPageKey(page))),
  });
  const existingSectionKeys = useMemo(() => {
    const rawKeys = (existingSectionsForPage?.data ?? []).map((s) => s.sectionKey);
    // A WATER row saved under an old (pre-rename) sectionKey is the same
    // section as its new-key counterpart until the backend migration has
    // run in this environment — canonicalize so an admin can't create a
    // "home-featured-products" duplicate while real content still sits
    // under "FEATURED_PRODUCTS", etc.
    return new Set(isWaterProject ? rawKeys.map(resolveCanonicalWaterSectionKey) : rawKeys);
  }, [existingSectionsForPage, isWaterProject]);

  useEffect(() => {
    if (!hasGuidedSections) return;
    if (sectionKey && !sectionOptions.some((s) => s.sectionKey === sectionKey)) {
      setValue('sectionKey', '');
      setValue('sectionType', '');
    }
    // Only re-run when the available options for the page change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasGuidedSections, sectionOptions]);

  function handleSectionSelect(nextSectionKey: string | null) {
    const definition = sectionOptions.find((s) => s.sectionKey === nextSectionKey);
    if (!definition) return;
    setValue('sectionKey', definition.sectionKey, { shouldValidate: true });
    setValue('sectionType', definition.sectionType, { shouldValidate: true });
  }

  async function onSubmit(values: CreateCmsSectionFormValues) {
    setServerError(null);

    if (existingSectionKeys.has(values.sectionKey)) {
      setServerError(
        `A "${values.sectionKey}" section already exists for ${project.label}. Edit the existing section instead of creating a duplicate.`,
      );
      return;
    }

    try {
      for (const lang of ['EN', 'KM'] as LanguageCode[]) {
        if (values.translations[lang].contentJson.trim() !== '') {
          JSON.parse(values.translations[lang].contentJson);
        }
      }
    } catch {
      setServerError('Additional Content must be valid JSON.');
      return;
    }

    let sectionIdFromApi: string | null = null;

    try {
      const sectionRes = await createCmsSection({
        project: project.code,
        pageKey: values.page,
        sectionKey: values.sectionKey,
        sectionType: values.sectionType,
        displayOrder: values.displayOrder,
        ...(primaryMedia ? { primaryMediaId: primaryMedia.id } : {}),
      });
      sectionIdFromApi = sectionRes.id;

      await Promise.all(
        (['EN', 'KM'] as LanguageCode[]).map((lang) => {
          const input = toTranslationInput(values.translations[lang]);
          if (Object.keys(input).length === 0) return Promise.resolve();
          return upsertCmsSectionTranslation(sectionIdFromApi!, lang, input);
        }),
      );

      toast.success('Section saved as draft');
      router.push(`/admin/${slug}/cms/${sectionIdFromApi}/preview`);
    } catch (error: unknown) {
      // If translation upsert failed but section was created, try retrying only translations
      if (sectionIdFromApi) {
        try {
          await Promise.all(
            (['EN', 'KM'] as LanguageCode[]).map((lang) => {
              const input = toTranslationInput(values.translations[lang]);
              if (Object.keys(input).length === 0) return Promise.resolve();
              return upsertCmsSectionTranslation(sectionIdFromApi as string, lang, input);
            }),
          );
          toast.success('Section saved as draft (translations retried)');
          router.push(`/admin/${slug}/cms/${sectionIdFromApi}/preview`);
          return;
        } catch {
          // Translation retry also failed - fall through to error below
        }
      }

      const rawMessage =
        error instanceof Error ? error.message : 'Unable to save the section. Please try again.';
      const message = /duplicate|unique|already exists/i.test(rawMessage)
        ? `A section with the key "${values.sectionKey}" already exists for this project.`
        : rawMessage;
      setServerError(message);
    }
  }

  return (
    <div>
      <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[#7C8798]">
        <Link href={`/admin/${slug}/cms`} className="transition-colors hover:text-[#44546F]">
          CMS Sections
        </Link>
        <span>›</span>
        <span className="font-semibold text-[#44546F]">Create Section</span>
      </div>

      <div className="mt-2 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-saat-ink text-[27px] font-bold tracking-tight">
              Create CMS Section
            </h1>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold"
              style={{
                borderColor: `${project.accent}30`,
                background: `${project.accent}14`,
                color: project.accent,
              }}
            >
              <span className="size-1.5 rounded-full" style={{ background: project.accent }} />
              {project.label}
            </span>
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Create a new content section for the {project.label} public website.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            nativeButton={false}
            render={<Link href={`/admin/${slug}/cms`} />}
            className="text-saat-ink h-10 border-[#CBD3DE] bg-white px-3.5 text-xs font-bold"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void handleSubmit(onSubmit)()}
            disabled={isSubmitting}
            className="bg-saat-blue hover:bg-saat-dark h-10 px-3.5 text-xs font-bold text-white"
          >
            <Check className="size-4" />
            {isSubmitting ? 'Saving...' : 'Save Draft'}
          </Button>
        </div>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {serverError}
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_310px]"
        noValidate
      >
        <section className="min-w-0">
          <article className="border-saat-border rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-5 py-4">
              <h2 className="text-saat-ink text-sm font-semibold">Section Information</h2>
              <p className="text-saat-muted mt-1 text-[11px] leading-snug">
                Define where the section appears and how it is identified inside the CMS.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                  Page <span className="text-[#C9372C]">*</span>
                </Label>
                <Controller
                  control={control}
                  name="page"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} items={pageOptions}>
                      <SelectTrigger className="text-saat-ink h-10 w-full rounded-lg border-[#CAD2DE] bg-white text-[11px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="start" alignItemWithTrigger={false}>
                        {Object.entries(pageOptions).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={errors.page?.message} />
              </div>

              {hasGuidedSections ? (
                <div className="sm:col-span-2">
                  <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                    Section <span className="text-[#C9372C]">*</span>
                  </Label>
                  <Select value={sectionKey} onValueChange={handleSectionSelect}>
                    <SelectTrigger className="text-saat-ink h-10 w-full rounded-lg border-[#CAD2DE] bg-white text-[11px]">
                      <SelectValue placeholder="Select section" />
                    </SelectTrigger>
                    <SelectContent align="start" alignItemWithTrigger={false}>
                      {sectionOptions.map((option) => {
                        const isTaken = existingSectionKeys.has(option.sectionKey);
                        return (
                          <SelectItem
                            key={option.sectionKey}
                            value={option.sectionKey}
                            disabled={isTaken}
                          >
                            {option.label}
                            {isTaken ? ' (already exists)' : ''}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>

                  <input type="hidden" {...register('sectionType')} />
                  <input type="hidden" {...register('sectionKey')} />
                  <FieldError message={errors.sectionType?.message ?? errors.sectionKey?.message} />
                  {sectionKey && sectionType && (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                      <span className="rounded bg-[#EDF2F7] px-1.5 py-0.5 font-semibold text-[#526176]">
                        Section Key: {sectionKey}
                      </span>
                      <span className="rounded bg-[#EDF2F7] px-1.5 py-0.5 font-semibold text-[#526176]">
                        Section Type: {sectionType}
                      </span>
                    </div>
                  )}
                  <HelpText>
                    Section Key and Section Type are derived automatically from your choice.
                  </HelpText>
                </div>
              ) : (
                <>
                  <div>
                    <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                      Section Type <span className="text-[#C9372C]">*</span>
                    </Label>
                    <Controller
                      control={control}
                      name="sectionType"
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger className="text-saat-ink h-10 w-full rounded-lg border-[#CAD2DE] bg-white text-[11px]">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent align="start" alignItemWithTrigger={false}>
                            {SECTION_TYPE_OPTIONS.map((option) => (
                              <SelectItem key={option} value={option}>
                                {option}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <FieldError message={errors.sectionType?.message} />
                  </div>

                  <div>
                    <Label
                      className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                      htmlFor="section-key"
                    >
                      Section Key <span className="text-[#C9372C]">*</span>
                    </Label>
                    <Input
                      id="section-key"
                      {...register('sectionKey')}
                      aria-invalid={Boolean(errors.sectionKey)}
                      className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                    />
                    <FieldError message={errors.sectionKey?.message} />
                    <HelpText>Unique internal key, for example: hero-home.</HelpText>
                  </div>
                </>
              )}

              <div>
                <Label
                  className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                  htmlFor="display-order"
                >
                  Display Order <span className="text-[#C9372C]">*</span>
                </Label>
                <Input
                  type="number"
                  min={0}
                  id="display-order"
                  {...register('displayOrder', { valueAsNumber: true })}
                  aria-invalid={Boolean(errors.displayOrder)}
                  className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                />
                <FieldError message={errors.displayOrder?.message} />
                <HelpText>Controls the section position on the page.</HelpText>
              </div>
            </div>
          </article>

          <article className="border-saat-border mt-5 rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-5 py-4">
              <h2 className="text-saat-ink text-sm font-semibold">Content</h2>
              <p className="text-saat-muted mt-1 text-[11px] leading-snug">
                Add the public-facing content in English and Khmer.
              </p>
            </div>

            <div className="p-5">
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

                {(['EN', 'KM'] as LanguageCode[]).map((lang) => (
                  <TabsContent key={lang} value={lang}>
                    <div className="grid grid-cols-1 gap-4">
                      <div className="sm:col-span-2">
                        <Label
                          htmlFor={`title-${lang}`}
                          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                        >
                          Title
                        </Label>
                        <Input
                          id={`title-${lang}`}
                          {...register(`translations.${lang}.title`)}
                          placeholder="Enter section title"
                          className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                        />
                        <FieldError message={errors.translations?.[lang]?.title?.message} />
                      </div>

                      <div className="sm:col-span-2">
                        <Label
                          htmlFor={`subtitle-${lang}`}
                          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                        >
                          Subtitle
                        </Label>
                        <Input
                          id={`subtitle-${lang}`}
                          {...register(`translations.${lang}.subtitle`)}
                          placeholder="Enter optional subtitle"
                          className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                        />
                        <FieldError message={errors.translations?.[lang]?.subtitle?.message} />
                      </div>

                      <div className="sm:col-span-2">
                        <Label
                          htmlFor={`description-${lang}`}
                          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                        >
                          Description
                        </Label>
                        <Textarea
                          id={`description-${lang}`}
                          {...register(`translations.${lang}.description`)}
                          placeholder="Enter section description"
                          className="text-saat-ink min-h-24 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
                        />
                        <FieldError message={errors.translations?.[lang]?.description?.message} />
                      </div>
                    </div>

                    <div className="my-4 h-px bg-[#EDF0F4]" />

                    <h3 className="text-saat-ink mb-3 text-xs font-bold">Call to Action</h3>

                    {isCtaSection && (
                      <p className="text-saat-muted mb-2 text-[10px] font-bold tracking-wide uppercase">
                        Primary Button
                      </p>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <Label
                          htmlFor={`button-text-${lang}`}
                          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                        >
                          Button Text
                        </Label>
                        <Input
                          id={`button-text-${lang}`}
                          {...register(`translations.${lang}.buttonText`)}
                          placeholder="Example: Learn more"
                          className="text-saat-ink h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                        />
                        <FieldError message={errors.translations?.[lang]?.buttonText?.message} />
                      </div>

                      <div>
                        <Label
                          htmlFor={`button-url-${lang}`}
                          className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                        >
                          Button URL
                        </Label>
                        <Controller
                          control={control}
                          name={`translations.${lang}.buttonUrl`}
                          render={({ field }) => (
                            <ButtonLinkField
                              id={`button-url-${lang}`}
                              slug={slug}
                              value={field.value}
                              onChange={field.onChange}
                              error={errors.translations?.[lang]?.buttonUrl?.message}
                            />
                          )}
                        />
                      </div>
                    </div>

                    {isCtaSection ? (
                      <>
                        <div className="my-4 h-px bg-[#EDF0F4]" />

                        <p className="text-saat-muted mb-2 text-[10px] font-bold tracking-wide uppercase">
                          Secondary Button
                        </p>

                        <Controller
                          control={control}
                          name={`translations.${lang}.contentJson`}
                          render={({ field }) => (
                            <StructuredContentEditor
                              sectionType={sectionType}
                              sectionKey={sectionKey}
                              slug={slug}
                              value={field.value}
                              onChange={field.onChange}
                              error={errors.translations?.[lang]?.contentJson?.message}
                            />
                          )}
                        />
                      </>
                    ) : (
                      <>
                        <div className="my-4 h-px bg-[#EDF0F4]" />

                        <h3 className="text-saat-ink mb-3 text-xs font-bold">Structured Content</h3>

                        <div>
                          <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                            Additional Content
                          </Label>
                          <Controller
                            control={control}
                            name={`translations.${lang}.contentJson`}
                            render={({ field }) => (
                              <StructuredContentEditor
                                sectionType={sectionType}
                                sectionKey={sectionKey}
                                slug={slug}
                                value={field.value}
                                onChange={field.onChange}
                                error={errors.translations?.[lang]?.contentJson?.message}
                              />
                            )}
                          />
                        </div>
                      </>
                    )}
                  </TabsContent>
                ))}
              </Tabs>
            </div>
          </article>

          <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-[#E2E7EE] pt-4">
            <Button
              type="button"
              variant="outline"
              nativeButton={false}
              render={<Link href={`/admin/${slug}/cms`} />}
              className="text-saat-ink h-10 border-[#CBD3DE] bg-white px-3.5 text-xs font-bold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled
              title="Preview is enabled after the draft has been saved"
              className="h-10 cursor-not-allowed border-[#E1E5EB] bg-[#F2F4F7] px-3.5 text-xs font-bold text-[#98A2B3]"
            >
              <Eye className="size-4" />
              Preview
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-saat-blue hover:bg-saat-dark h-10 px-3.5 text-xs font-bold text-white"
            >
              {isSubmitting ? 'Saving...' : 'Save Draft'}
            </Button>
          </div>
        </section>

        <aside className="space-y-5">
          <article className="border-saat-border rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-5 py-4">
              <h2 className="text-saat-ink text-sm font-semibold">Publishing</h2>
              <p className="text-saat-muted mt-1 text-[11px] leading-snug">
                New sections start as drafts.
              </p>
            </div>

            <div className="px-5">
              <div className="flex items-center justify-between gap-3 border-b border-[#EDF0F4] py-3">
                <div>
                  <div className="text-saat-ink text-[11px] font-semibold">Status</div>
                  <div className="text-saat-muted mt-0.5 text-[10px]">Current content state</div>
                </div>
                <span className="rounded-full bg-[#F0F2F5] px-2 py-1 text-[10px] font-bold text-[#667085]">
                  DRAFT
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border-b border-[#EDF0F4] py-3">
                <div>
                  <div className="text-saat-ink text-[11px] font-semibold">Visible</div>
                  <div className="text-saat-muted mt-0.5 text-[10px]">
                    Show the section publicly after it is published.
                  </div>
                </div>
                <Switch checked={visible} onCheckedChange={setVisible} disabled />
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <div>
                  <div className="text-saat-ink text-[11px] font-semibold">Project</div>
                  <div className="text-saat-muted mt-0.5 text-[10px]">
                    Content belongs to this workspace.
                  </div>
                </div>
                <span className="rounded-full bg-[#F0F2F5] px-2 py-1 text-[10px] font-bold text-[#667085]">
                  {project.label.toUpperCase()}
                </span>
              </div>
            </div>
          </article>

          <article className="border-saat-border rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-5 py-4">
              <h2 className="text-saat-ink text-sm font-semibold">Primary Media</h2>
              <p className="text-saat-muted mt-1 text-[11px] leading-snug">
                Select the main image or media asset for this section.
              </p>
            </div>

            <div className="p-5">
              {primaryMedia ? (
                <div className="overflow-hidden rounded-lg border border-[#EDF0F4] bg-[#FAFBFC]">
                  <div className="flex h-32 items-center justify-center bg-gradient-to-br from-[#D9F4F7] to-[#EDF9F8] text-[#587185]">
                    {mediaThumbSrc(primaryMedia) ? (
                      // eslint-disable-next-line @next/next/no-img-element -- dynamic, arbitrary-host media URL not a fit for next/image's remote allowlist.
                      <img
                        src={mediaThumbSrc(primaryMedia)!}
                        alt={primaryMedia.altText ?? primaryMedia.originalFilename}
                        className="size-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="size-8" />
                    )}
                  </div>
                  <div className="px-3 py-2.5">
                    <div className="truncate text-[10px] font-semibold">
                      {primaryMedia.originalFilename}
                    </div>
                    <div className="mt-0.5 text-[9px] text-[#667085]">From Media Library</div>
                    <div className="mt-2.5 flex gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsMediaPickerOpen(true)}
                        className="h-8 border-[#CBD3DE] bg-white px-2.5 text-[10px] font-bold text-[#344054]"
                      >
                        Replace
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setPrimaryMedia(null)}
                        className="h-8 border-[#CBD3DE] bg-white px-2.5 text-[10px] font-bold text-[#344054]"
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border-[1.5px] border-dashed border-[#C7D0DC] bg-[#FAFBFC] px-4 py-5 text-center">
                  <div className="mx-auto mb-2 grid size-10 place-items-center rounded-lg bg-[#EEF3F8] text-[#667085]">
                    <svg
                      className="size-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    >
                      <rect x="3" y="4" width="18" height="16" rx="2" />
                      <circle cx="8.5" cy="9" r="1.5" />
                      <path d="M21 15l-5-5L5 20" />
                    </svg>
                  </div>
                  <div className="text-saat-ink text-[11px] font-semibold">No media selected</div>
                  <p className="text-saat-muted mx-auto mt-1 max-w-[190px] text-[10px] leading-snug">
                    Choose an existing asset from the Media Library.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsMediaPickerOpen(true)}
                    className="mt-3 h-8 border-[#CBD3DE] bg-white px-3 text-[10px] font-bold text-[#344054]"
                  >
                    Choose Media
                  </Button>
                </div>
              )}
            </div>
          </article>

          <article className="border-saat-border rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-5 py-4">
              <h2 className="text-saat-ink text-sm font-semibold">Creation Flow</h2>
            </div>

            <div className="p-5">
              <div className="rounded-lg border border-[#DCE7F7] bg-[#F4F8FE] px-3.5 py-3 text-[10px] leading-relaxed text-[#526176]">
                <div className="text-saat-ink mb-1 text-[11px] font-semibold">
                  Recommended workflow
                </div>
                1. Complete section information
                <br />
                2. Add English and Khmer content
                <br />
                3. Select primary media
                <br />
                4. Save as Draft
                <br />
                5. Preview the saved section
                <br />
                6. Publish from the editor
              </div>
            </div>
          </article>
        </aside>
      </form>

      <MediaPickerDialog
        open={isMediaPickerOpen}
        title="Select Primary Media"
        defaultProject={project.code}
        onClose={() => setIsMediaPickerOpen(false)}
        onSelect={(media) => setPrimaryMedia(media)}
      />
    </div>
  );
}
