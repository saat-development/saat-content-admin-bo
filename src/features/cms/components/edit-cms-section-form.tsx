'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Eye, ImagePlus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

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

import { MediaPickerDialog } from '@/features/site-settings/components/media-picker-dialog';

import {
  fetchCmsSectionById,
  updateCmsSection,
  updateCmsSectionStatus,
  upsertCmsSectionTranslation,
} from '../api/cms-api';
import type {
  CmsSectionDetail,
  CmsSectionStatus,
  CmsSectionTranslationInput,
  LanguageCode,
} from '../types';
import { isGuidedContactInfoSection } from '../wash/guided-wash-contact-info-sections';
import { isGuidedContactOfficeSection } from '../wash/guided-wash-contact-office-sections';
import { isGuidedCtaSection } from '../wash/guided-wash-cta-sections';
import { isGuidedFaqSection } from '../wash/guided-wash-faq-sections';
import { isGuidedHeroSection } from '../wash/guided-wash-hero-sections';
import { getStandardCardSectionConfig } from '../wash/wash-standard-card-sections';
import { findWashSectionByKey } from '../wash/wash-sections';
import { findWaterSectionByKey, resolveCanonicalWaterSectionKey } from '../water/water-sections';
import { ButtonLinkField } from '../shared/components/button-link-field';
import { countIncompleteContactInfoItems } from '../shared/components/contact-info-editor';
import {
  countInvalidOfficeDetails,
  isContactOfficeAddressAndDirectionsIncomplete,
} from '../shared/components/contact-office-editor';
import {
  isSecondaryButtonIncomplete,
  isSecondaryButtonPairIncomplete,
} from '../shared/components/cta-secondary-button-editor';
import { countIncompleteFaqItems } from '../wash/components/faq-editor';
import {
  hasBlankHeroImages,
  hasBlankHeroTrustItems,
  isHeroSecondaryButtonIncomplete,
} from '../wash/components/hero-editor';
import {
  countIncompleteStandardCardItems,
  countStandardCardItems,
} from '../shared/components/standard-cards-editor';
import { hasBlankAboutPreviewChecklistItems } from '../water/components/about-preview-editor';
import { hasBlankFeaturedProductIds } from '../water/components/featured-products-editor';
import { hasBlankGalleryImages } from '../water/components/gallery-editor';
import { hasIncompleteHowItWorksItems } from '../water/components/how-it-works-editor';
import { countIncompleteImpactStats } from '../water/components/impact-stats-editor';
import { isMissionVisionIncomplete } from '../water/components/mission-vision-editor';
import { countIncompletePartners } from '../water/components/partners-editor';
import { countIncompleteTestimonials } from '../water/components/testimonials-editor';
import {
  hasBlankWaterHeroImages,
  hasIncompleteWaterHeroStats,
  isWaterHeroSecondaryButtonIncomplete,
} from '../water/components/water-hero-editor';
import { isGuidedAboutPreviewSection } from '../water/guided-water-about-preview-sections';
import { isGuidedWaterContactInfoSection } from '../water/guided-water-contact-info-sections';
import { isGuidedWaterContactOfficeSection } from '../water/guided-water-contact-office-sections';
import { isGuidedFeaturedProductsSection } from '../water/guided-water-featured-products-sections';
import { isGuidedWaterGallerySection } from '../water/guided-water-gallery-sections';
import { isGuidedWaterHeroSection } from '../water/guided-water-hero-sections';
import { isGuidedHomeCtaSection } from '../water/guided-water-home-cta-sections';
import { isGuidedHowItWorksSection } from '../water/guided-water-how-it-works-sections';
import { isGuidedImpactStatsSection } from '../water/guided-water-impact-stats-sections';
import { isGuidedWaterMissionVisionSection } from '../water/guided-water-mission-vision-sections';
import { isGuidedPartnersSection } from '../water/guided-water-partners-sections';
import { isGuidedTestimonialsSection } from '../water/guided-water-testimonials-sections';
import { isGuidedWhoWeAreSection } from '../water/guided-water-who-we-are-sections';
import { isWhoWeAreIncomplete } from '../water/components/who-we-are-editor';
import { getWaterStandardCardSectionConfig } from '../water/water-standard-card-sections';
import { StructuredContentEditor } from '../shared/components/structured-content-editor';

const PAGE_OPTIONS: Record<string, string> = {
  Home: 'Home',
  About: 'About',
  FAQ: 'FAQ',
  Contact: 'Contact',
};

const SECTION_TYPE_OPTIONS = ['Hero', 'Introduction', 'About', 'Cards', 'FAQ', 'Contact', 'CTA'];

export type TranslationFormValues = {
  title: string;
  subtitle: string;
  description: string;
  buttonText: string;
  buttonUrl: string;
  contentJson: string;
};

type EditFormValues = {
  page: string;
  sectionType: string;
  sectionKey: string;
  displayOrder: number;
  translations: Record<LanguageCode, TranslationFormValues>;
};

const editTranslationSchema = z.object({
  title: z.string().max(255, 'Title must be 255 characters or fewer'),
  subtitle: z.string().max(500, 'Subtitle must be 500 characters or fewer'),
  description: z.string(),
  buttonText: z.string().max(100, 'Button text must be 100 characters or fewer'),
  buttonUrl: z.string().max(500, 'Button URL must be 500 characters or fewer'),
  contentJson: z.string(),
});

function isTranslationEmpty(t: z.infer<typeof editTranslationSchema>): boolean {
  return (
    !t.title.trim() &&
    !t.subtitle.trim() &&
    !t.description.trim() &&
    !t.buttonText.trim() &&
    !t.buttonUrl.trim() &&
    !t.contentJson.trim()
  );
}

type SelectedMedia = {
  id: string;
  publicUrl: string;
  originalFilename: string;
  altText?: string | null;
} | null;

function mediaThumbSrc(media: SelectedMedia): string | null {
  const rawUrl = media?.publicUrl?.trim();
  if (!rawUrl) return null;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;

  const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');
  return `${baseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

const baseEditFormSchema = z.object({
  page: z.string().trim().min(1, 'Page is required'),
  sectionType: z.string().trim().min(1, 'Section type is required'),
  sectionKey: z
    .string()
    .trim()
    .min(1, 'Section key is required')
    .max(100, 'Section key must be 100 characters or fewer'),
  displayOrder: z.number().int().min(0, 'Display order must be 0 or greater'),
  translations: z.object({
    EN: editTranslationSchema,
    KM: editTranslationSchema,
  }),
});

const washGuidedEditFormSchema = baseEditFormSchema.superRefine((values, ctx) => {
  const config = getStandardCardSectionConfig(values.sectionKey);

  for (const lang of ['EN', 'KM'] as const) {
    const translation = values.translations[lang];
    if (isTranslationEmpty(translation)) continue;

    if (config) {
      const jsonKey = config.jsonKey ?? 'items';
      if (config.minItems) {
        const count = countStandardCardItems(translation.contentJson, jsonKey);
        if (count < config.minItems) {
          ctx.addIssue({
            code: 'custom',
            path: ['translations', lang, 'contentJson'],
            message: `Add at least ${config.minItems} ${config.itemLabel.toLowerCase()}s.`,
          });
        }
      }

      if (countIncompleteStandardCardItems(translation.contentJson, jsonKey) > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each item needs a title and description.',
        });
      }
    }

    if (isGuidedFaqSection(values.sectionKey)) {
      if (countIncompleteFaqItems(translation.contentJson) > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each question needs both a question and an answer.',
        });
      }
    }

    if (isGuidedCtaSection(values.sectionKey)) {
      if (isSecondaryButtonIncomplete(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Secondary button needs both text and a URL, or leave both blank.',
        });
      }
    }

    if (isGuidedHeroSection(values.sectionKey)) {
      if (hasBlankHeroImages(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Remove blank hero images, or fill them in.',
        });
      }
      if (hasBlankHeroTrustItems(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Remove blank trust items, or fill them in.',
        });
      }
      if (isHeroSecondaryButtonIncomplete(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Secondary button needs both text and a URL, or leave both blank.',
        });
      }
    }

    if (isGuidedContactInfoSection(values.sectionKey)) {
      if (countIncompleteContactInfoItems(translation.contentJson) > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each contact item needs a title, value, and description.',
        });
      }
    }

    if (isGuidedContactOfficeSection(values.sectionKey)) {
      if (countInvalidOfficeDetails(translation.contentJson) > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each office detail needs a title and at least one non-blank line.',
        });
      }
    }
  }
});

const waterGuidedEditFormSchema = baseEditFormSchema.superRefine((values, ctx) => {
  const config = getWaterStandardCardSectionConfig(values.sectionKey);

  for (const lang of ['EN', 'KM'] as const) {
    const translation = values.translations[lang];
    if (isTranslationEmpty(translation)) continue;

    // Any button/CTA field pair (primary Button Text/URL, common to every
    // section) — if one half is filled, the other is required too. Checked
    // for every Water section, not just guided ones, since Button Text/URL
    // aren't specific to any single guided editor.
    if (isSecondaryButtonPairIncomplete(translation.buttonText, translation.buttonUrl)) {
      ctx.addIssue({
        code: 'custom',
        path: ['translations', lang, 'buttonUrl'],
        message: 'Button needs both text and a URL, or leave both blank.',
      });
    }

    if (config) {
      const jsonKey = config.jsonKey ?? 'items';
      if (config.minItems) {
        const count = countStandardCardItems(translation.contentJson, jsonKey);
        if (count < config.minItems) {
          ctx.addIssue({
            code: 'custom',
            path: ['translations', lang, 'contentJson'],
            message: `Add at least ${config.minItems} ${config.itemLabel.toLowerCase()}s.`,
          });
        }
      }

      if (countIncompleteStandardCardItems(translation.contentJson, jsonKey) > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each item needs a title and description.',
        });
      }
    }

    if (isGuidedWaterContactInfoSection(values.sectionKey)) {
      if (countIncompleteContactInfoItems(translation.contentJson, true) > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each contact item needs a title, value, description, link, and action label.',
        });
      }
    }

    if (isGuidedWaterContactOfficeSection(values.sectionKey)) {
      if (countInvalidOfficeDetails(translation.contentJson) > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each office detail needs a title and at least one non-blank line.',
        });
      }
      if (isContactOfficeAddressAndDirectionsIncomplete(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Address Line 1, Address Line 2, and the Get Directions URL are all required.',
        });
      }
    }

    if (isGuidedTestimonialsSection(values.sectionKey)) {
      if (countIncompleteTestimonials(translation.contentJson) > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each testimonial needs a message, name, and role.',
        });
      }
    }

    if (isGuidedImpactStatsSection(values.sectionKey)) {
      if (countIncompleteImpactStats(translation.contentJson) > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each stat needs a value, label, and description.',
        });
      }
    }

    if (isGuidedPartnersSection(values.sectionKey)) {
      if (countIncompletePartners(translation.contentJson) > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each partner needs a name.',
        });
      }
    }

    if (isGuidedFeaturedProductsSection(values.sectionKey)) {
      if (hasBlankFeaturedProductIds(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Remove blank product IDs, or fill them in.',
        });
      }
    }

    if (isGuidedWaterGallerySection(values.sectionKey)) {
      if (hasBlankGalleryImages(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Remove blank gallery images, or fill them in.',
        });
      }
    }

    if (isGuidedAboutPreviewSection(values.sectionKey)) {
      if (hasBlankAboutPreviewChecklistItems(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Remove blank checklist items, or fill them in.',
        });
      }
    }

    if (isGuidedHowItWorksSection(values.sectionKey)) {
      if (hasIncompleteHowItWorksItems(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each step needs a title and description.',
        });
      }
    }

    if (isGuidedWaterMissionVisionSection(values.sectionKey)) {
      if (isMissionVisionIncomplete(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Both Mission and Vision are required.',
        });
      }
    }

    if (isGuidedWaterHeroSection(values.sectionKey)) {
      if (hasBlankWaterHeroImages(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Remove blank hero images, or fill them in.',
        });
      }
      if (hasIncompleteWaterHeroStats(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Each stat needs a title and description.',
        });
      }
      if (isWaterHeroSecondaryButtonIncomplete(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Secondary button needs both text and a URL, or leave both blank.',
        });
      }
    }

    if (isGuidedHomeCtaSection(values.sectionKey)) {
      if (isSecondaryButtonIncomplete(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message: 'Secondary button needs both text and a URL, or leave both blank.',
        });
      }
    }

    if (isGuidedWhoWeAreSection(values.sectionKey)) {
      if (isWhoWeAreIncomplete(translation.contentJson)) {
        ctx.addIssue({
          code: 'custom',
          path: ['translations', lang, 'contentJson'],
          message:
            'Add at least one description paragraph (no blanks) and exactly 3 complete cards.',
        });
      }
    }
  }
});

function buildEditFormSchema(isWashProject: boolean, isWaterProject: boolean) {
  if (isWashProject) return washGuidedEditFormSchema;
  if (isWaterProject) return waterGuidedEditFormSchema;
  return baseEditFormSchema;
}

export function toTranslationInput(t: TranslationFormValues): CmsSectionTranslationInput {
  return {
    title: t.title.trim() || null,
    subtitle: t.subtitle.trim() || null,
    description: t.description.trim() || null,
    buttonText: t.buttonText.trim() || null,
    buttonUrl: t.buttonUrl.trim() || null,

    contentJson: t.contentJson.trim() ? (JSON.parse(t.contentJson) as Record<string, unknown>) : {},
  };
}

function toTranslationFormValues(
  translations: CmsSectionDetail['translations'] | undefined | null,
  lang: LanguageCode,
): TranslationFormValues {
  if (!translations || !Array.isArray(translations)) {
    return {
      title: '',
      subtitle: '',
      description: '',
      buttonText: '',
      buttonUrl: '',
      contentJson: '',
    };
  }
  const t = translations.find((tr) => tr.language === lang);
  if (!t) {
    return {
      title: '',
      subtitle: '',
      description: '',
      buttonText: '',
      buttonUrl: '',
      contentJson: '',
    };
  }
  return {
    title: t.title ?? '',
    subtitle: t.subtitle ?? '',
    description: t.description ?? '',
    buttonText: t.buttonText ?? '',
    buttonUrl: t.buttonUrl ?? '',
    contentJson: t.contentJson ? JSON.stringify(t.contentJson, null, 2) : '',
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-[10px] font-medium text-red-600">{message}</p>;
}

function HelpText({ children }: { children: React.ReactNode }) {
  return <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">{children}</span>;
}

function StatusPill({ status }: { status: CmsSectionStatus }) {
  const styles: Record<CmsSectionStatus, string> = {
    DRAFT: 'bg-[#F0F2F5] text-[#667085]',
    PUBLISHED: 'bg-[#EAF8F1] text-[#16865C]',
    HIDDEN: 'bg-[#FEF3E7] text-[#B7791F]',
    ARCHIVED: 'bg-[#FEEFEE] text-[#C9372C]',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-1 text-[10px] font-bold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

async function upsertTranslationWithRetry(
  sectionId: string,
  lang: LanguageCode,
  input: CmsSectionTranslationInput,
): Promise<void> {
  const maxRetries = 2;
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      await upsertCmsSectionTranslation(sectionId, lang, input);
      return;
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

export function EditCmsSectionForm({ slug, sectionId }: { slug: ProjectSlug; sectionId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const project = PROJECTS[slug];
  const isWashProject = slug === 'wash';
  const isWaterProject = slug === 'water';
  const [serverError, setServerError] = useState<string | null>(null);
  const [section, setSection] = useState<CmsSectionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [primaryMedia, setPrimaryMedia] = useState<SelectedMedia>(null);
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<EditFormValues>({
    resolver: zodResolver(buildEditFormSchema(isWashProject, isWaterProject)),
    defaultValues: {
      page: 'Home',
      sectionType: '',
      sectionKey: '',
      displayOrder: 0,
      translations: {
        EN: {
          title: '',
          subtitle: '',
          description: '',
          buttonText: '',
          buttonUrl: '',
          contentJson: '',
        },
        KM: {
          title: '',
          subtitle: '',
          description: '',
          buttonText: '',
          buttonUrl: '',
          contentJson: '',
        },
      },
    },
  });

  function invalidateCmsQueries() {
    void queryClient.invalidateQueries({ queryKey: ['cms-sections', project.code] });
    void queryClient.invalidateQueries({ queryKey: ['cms-section-stats', project.code] });
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setLoadError(null);
        const data = await fetchCmsSectionById(sectionId);
        if (cancelled) return;

        if (data.project !== project.code) {
          setLoadError('This section does not belong to this project.');
          return;
        }

        // A WATER row saved under an old (pre-rename) sectionKey is the same
        // section as its new-key counterpart until the backend migration has
        // actually run in this environment — canonicalize on load so the
        // guided editor still dispatches, the registry lookup below still
        // matches, and saving this section (even unchanged) migrates it to
        // the canonical key going forward.
        const canonicalSectionKey = isWaterProject
          ? resolveCanonicalWaterSectionKey(data.sectionKey)
          : data.sectionKey;
        setSection({ ...data, sectionKey: canonicalSectionKey });
        setVisible(data.status === 'PUBLISHED');
        setPrimaryMedia(data.primaryMedia ?? null);
        reset({
          page: data.pageKey,
          sectionType: data.sectionType,
          sectionKey: canonicalSectionKey,
          displayOrder: data.displayOrder,
          translations: {
            EN: toTranslationFormValues(data.translations, 'EN'),
            KM: toTranslationFormValues(data.translations, 'KM'),
          },
        });
      } catch (err: unknown) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : 'Failed to load section data.';
        setLoadError(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [sectionId, reset, project.code, isWaterProject]);

  const sectionType = useWatch({ control, name: 'sectionType' });
  const sectionKey = useWatch({ control, name: 'sectionKey' });
  const isCtaSection = isWashProject && isGuidedCtaSection(sectionKey);

  const matchedSection = section
    ? isWashProject
      ? findWashSectionByKey(section.pageKey, section.sectionKey)
      : isWaterProject
        ? findWaterSectionByKey(section.pageKey, section.sectionKey)
        : undefined
    : undefined;

  async function onSubmit(values: EditFormValues): Promise<boolean> {
    setServerError(null);

    try {
      for (const lang of ['EN', 'KM'] as LanguageCode[]) {
        if (values.translations[lang].contentJson.trim() !== '') {
          JSON.parse(values.translations[lang].contentJson);
        }
      }
    } catch {
      setServerError('Additional Content must be valid JSON.');
      throw new Error('Invalid JSON');
    }

    try {
      const updatedSection = await updateCmsSection(sectionId, {
        pageKey: values.page,
        sectionKey: values.sectionKey,
        sectionType: values.sectionType,
        displayOrder: values.displayOrder,
        primaryMediaId: primaryMedia?.id ?? null,
      });

      setSection((prev) =>
        prev
          ? {
              ...prev,
              pageKey: updatedSection.pageKey,
              sectionKey: updatedSection.sectionKey,
              sectionType: updatedSection.sectionType,
              displayOrder: updatedSection.displayOrder,
              primaryMediaId: updatedSection.primaryMediaId,
              primaryMedia: updatedSection.primaryMedia,
            }
          : prev,
      );
      setPrimaryMedia(updatedSection.primaryMedia ?? null);

      const results = await Promise.allSettled(
        (['EN', 'KM'] as LanguageCode[]).map((lang) => {
          const input = toTranslationInput(values.translations[lang]);
          return upsertTranslationWithRetry(sectionId, lang, input);
        }),
      );

      const failures = results.filter((r) => r.status === 'rejected');
      if (failures.length > 0) {
        toast.warning(
          'Section metadata saved but some translations failed after retries. Please try again.',
        );
        invalidateCmsQueries();
        return false;
      }

      toast.success('Section updated successfully');
      invalidateCmsQueries();
      reset(values);
      return true;
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unable to save changes. Please try again.';
      setServerError(message);
      throw error;
    }
  }

  async function handleStatusChange(newStatus: CmsSectionStatus) {
    if (!section) return;

    if (isDirty) {
      const saved = await new Promise<boolean>((resolve) => {
        toast.warning('Save your changes before changing status.', {
          action: {
            label: 'Save first',
            onClick: () => {
              void handleSubmit(
                (values) => onSubmit(values).then((ok) => resolve(ok)),
                () => resolve(false),
              )();
            },
          },
          duration: 8000,
        });
      });
      if (!saved) return;
    }

    try {
      await updateCmsSectionStatus(sectionId, newStatus);
      setSection({ ...section, status: newStatus });
      setVisible(newStatus === 'PUBLISHED');
      invalidateCmsQueries();
      toast.success(`Section ${newStatus.toLowerCase()}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update status.';
      toast.error(message);
    }
  }

  async function handlePreview() {
    if (isDirty) {
      await new Promise<void>((resolve) => {
        toast('Save unsaved changes before previewing?', {
          action: {
            label: 'Save & Preview',
            onClick: async () => {
              let success = false;
              await handleSubmit(
                (values) =>
                  onSubmit(values).then((ok) => {
                    success = ok;
                  }),
                () => {},
              )();
              if (success) router.push(`/admin/${slug}/cms/${sectionId}/preview`);
              resolve();
            },
          },
          cancel: {
            label: 'Discard',
            onClick: () => {
              router.push(`/admin/${slug}/cms/${sectionId}/preview`);
              resolve();
            },
          },
          duration: 10000,
        });
      });
      return;
    }
    router.push(`/admin/${slug}/cms/${sectionId}/preview`);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-sm text-[#667085]">Loading section...</div>
      </div>
    );
  }

  if (loadError || !section) {
    return (
      <div className="py-20 text-center">
        <p className="text-sm text-red-600">{loadError ?? 'Section not found.'}</p>
        <Button
          type="button"
          variant="outline"
          nativeButton={false}
          render={<Link href={`/admin/${slug}/cms`} />}
          className="mt-4 h-10 border-[#CBD3DE] bg-white px-3.5 text-xs font-bold"
        >
          Back to CMS
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[#7C8798]">
        <Link href={`/admin/${slug}/cms`} className="transition-colors hover:text-[#44546F]">
          CMS Sections
        </Link>
        <span>&#8250;</span>
        <span className="text-[#44546F]">{section.sectionKey}</span>
        <span>&#8250;</span>
        <span className="font-semibold text-[#44546F]">Edit</span>
      </div>

      <div className="mt-2 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-saat-ink text-[27px] font-bold tracking-tight">Edit CMS Section</h1>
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
            Update the {section.sectionType} - {section.pageKey} section and manage its publishing
            state.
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
            variant="outline"
            onClick={() => void handlePreview()}
            className="text-saat-ink h-10 border-[#CBD3DE] bg-white px-3.5 text-xs font-bold"
          >
            <Eye className="size-4" />
            Preview
          </Button>
          <Button
            type="button"
            onClick={() =>
              void handleSubmit(
                (values) => onSubmit(values).catch(() => {}),
                () => {},
              )()
            }
            disabled={isSubmitting}
            className="bg-saat-blue hover:bg-saat-dark h-10 px-3.5 text-xs font-bold text-white"
          >
            <Check className="size-4" />
            {isSubmitting ? 'Saving...' : 'Save Changes'}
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
        onSubmit={handleSubmit((values) => onSubmit(values).catch(() => {}))}
        className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_310px]"
        noValidate
      >
        <section className="min-w-0">
          <article className="border-saat-border rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-5 py-4">
              <h2 className="text-saat-ink text-sm font-semibold">Section Information</h2>
              <p className="text-saat-muted mt-1 text-[11px] leading-snug">
                Update the page, type, internal key and display order.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              {matchedSection ? (
                <div className="sm:col-span-2">
                  <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                    Page &amp; Section
                  </Label>
                  <div className="text-saat-ink flex h-10 items-center rounded-lg border border-[#CAD2DE] bg-[#F7F9FB] px-3 text-[11px] font-semibold">
                    {section.pageKey} &rsaquo; {matchedSection.label}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                    <span className="rounded bg-[#EDF2F7] px-1.5 py-0.5 font-semibold text-[#526176]">
                      Section Key: {section.sectionKey}
                    </span>
                    <span className="rounded bg-[#EDF2F7] px-1.5 py-0.5 font-semibold text-[#526176]">
                      Section Type: {section.sectionType}
                    </span>
                  </div>
                  <HelpText>
                    This is a recognized {project.label} section. Page, Section Type and Section Key
                    are fixed to keep this section working on the public site.
                  </HelpText>
                  {/* Registered so the unchanged values still submit with the form. */}
                  <input type="hidden" {...register('page')} />
                  <input type="hidden" {...register('sectionType')} />
                  <input type="hidden" {...register('sectionKey')} />
                </div>
              ) : (
                <>
                  <div>
                    <Label className="mb-1.5 text-[11px] font-bold text-[#44546F]">
                      Page <span className="text-[#C9372C]">*</span>
                    </Label>
                    <Controller
                      control={control}
                      name="page"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          items={PAGE_OPTIONS}
                        >
                          <SelectTrigger className="text-saat-ink h-10 w-full rounded-lg border-[#CAD2DE] bg-white text-[11px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent align="start" alignItemWithTrigger={false}>
                            {Object.entries(PAGE_OPTIONS).map(([value, label]) => (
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
                    <HelpText>
                      Legacy/custom section — this key does not match a known WASH section, so it
                      stays freely editable and its value is preserved as-is.
                    </HelpText>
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
                <HelpText>Controls the position on the public page.</HelpText>
              </div>
            </div>
          </article>

          <article className="border-saat-border mt-5 rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-5 py-4">
              <h2 className="text-saat-ink text-sm font-semibold">Content</h2>
              <p className="text-saat-muted mt-1 text-[11px] leading-snug">
                Edit public-facing content in English and Khmer.
              </p>
            </div>

            <div className="p-5">
              <Tabs defaultValue="content">
                <TabsList
                  variant="line"
                  className="border-saat-border mb-4 w-1 justify-start gap-1 border-b"
                >
                  <TabsTrigger value="content">Content</TabsTrigger>
                </TabsList>

                <TabsContent value="content">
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
                            <FieldError
                              message={errors.translations?.[lang]?.description?.message}
                            />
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
                            <FieldError
                              message={errors.translations?.[lang]?.buttonText?.message}
                            />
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

                            <h3 className="text-saat-ink mb-3 text-xs font-bold">
                              Structured Content
                            </h3>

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
                </TabsContent>
              </Tabs>
            </div>
          </article>

          <div className="mt-5 flex items-center justify-between rounded-xl border border-[#EDF0F4] bg-white px-4 py-3">
            <div className="flex items-center gap-2 text-[10px] text-[#667085]">
              <span className="size-1.5 rounded-full bg-[#23A36D]" />
              Last saved by Admin
            </div>
            <div className="flex gap-2.5">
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
                variant="outline"
                onClick={() => void handlePreview()}
                className="text-saat-ink h-10 border-[#CBD3DE] bg-white px-3.5 text-xs font-bold"
              >
                <Eye className="size-4" />
                Preview
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-saat-blue hover:bg-saat-dark h-10 px-3.5 text-xs font-bold text-white"
              >
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <article className="border-saat-border rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-5 py-4">
              <h2 className="text-saat-ink text-sm font-semibold">Publishing</h2>
              <p className="text-saat-muted mt-1 text-[11px] leading-snug">
                Manage the section&apos;s current public state.
              </p>
            </div>

            <div className="px-5">
              <div className="flex items-center justify-between gap-3 border-b border-[#EDF0F4] py-3">
                <div>
                  <div className="text-saat-ink text-[11px] font-semibold">Status</div>
                  <div className="text-saat-muted mt-0.5 text-[10px]">Current publishing state</div>
                </div>
                <StatusPill status={section.status} />
              </div>

              <div className="flex items-center justify-between gap-3 border-b border-[#EDF0F4] py-3">
                <div>
                  <div className="text-saat-ink text-[11px] font-semibold">Visible</div>
                  <div className="text-saat-muted mt-0.5 text-[10px]">
                    Show this section on the public website.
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
                <span className="rounded-full bg-[#EAF2FF] px-2 py-1 text-[10px] font-bold text-[#0052CC]">
                  {project.label.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="space-y-2 px-5 pt-3 pb-5">
              <Button
                type="button"
                onClick={() => void handleStatusChange('PUBLISHED')}
                disabled={section.status === 'PUBLISHED'}
                className="bg-saat-blue hover:bg-saat-dark h-10 w-full px-3.5 text-xs font-bold text-white"
              >
                Publish Changes
              </Button>
              <Button
                type="button"
                onClick={() => void handleStatusChange('HIDDEN')}
                disabled={section.status === 'HIDDEN'}
                variant="outline"
                className="text-saat-ink h-10 w-full border-[#CBD3DE] bg-white px-3.5 text-xs font-bold"
              >
                Hide Section
              </Button>
              <Button
                type="button"
                onClick={() => void handleStatusChange('ARCHIVED')}
                disabled={section.status === 'ARCHIVED'}
                variant="outline"
                className="text-saat-ink h-10 w-full border-[#F0C8C3] bg-[#FFF6F4] px-3.5 text-xs font-bold text-[#C9372C]"
              >
                Archive Section
              </Button>
            </div>
          </article>

          <article className="border-saat-border rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-5 py-4">
              <h2 className="text-saat-ink text-sm font-semibold">Primary Media</h2>
              <p className="text-saat-muted mt-1 text-[11px] leading-snug">
                Main image used by this section.
              </p>
            </div>

            <div className="p-5">
              <div className="overflow-hidden rounded-lg border border-[#EDF0F4] bg-[#FAFBFC]">
                <div className="flex h-32 items-center justify-center bg-gradient-to-br from-[#D9F4F7] to-[#EDF9F8] text-[#587185]">
                  {primaryMedia && mediaThumbSrc(primaryMedia) ? (
                    // eslint-disable-next-line @next/next/no-img-element -- dynamic, arbitrary-host media URL not a fit for next/image's remote allowlist.
                    <img
                      src={mediaThumbSrc(primaryMedia)!}
                      alt={primaryMedia.altText ?? primaryMedia.originalFilename}
                      className="size-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="size-11" />
                  )}
                </div>
                <div className="px-3 py-2.5">
                  <div className="truncate text-[10px] font-semibold">
                    {primaryMedia ? primaryMedia.originalFilename : 'No media selected'}
                  </div>
                  <div className="mt-0.5 text-[9px] text-[#667085]">
                    {primaryMedia ? 'From Media Library' : 'Select from the Media Library.'}
                  </div>
                  <div className="mt-2.5 flex gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsMediaPickerOpen(true)}
                      className="h-8 border-[#CBD3DE] bg-white px-2.5 text-[10px] font-bold text-[#344054]"
                    >
                      {primaryMedia ? 'Replace' : 'Choose Media'}
                    </Button>
                    {primaryMedia ? (
                      <Button
                        type="button"
                        variant="outline"
                        nativeButton={false}
                        render={<Link href={`/admin/${slug}/media/${primaryMedia.id}`} />}
                        className="h-8 border-[#CBD3DE] bg-white px-2.5 text-[10px] font-bold text-[#344054]"
                      >
                        View Media
                      </Button>
                    ) : null}
                  </div>
                  {primaryMedia && (
                    <button
                      type="button"
                      onClick={() => setPrimaryMedia(null)}
                      className="mt-1.5 text-[9px] font-bold text-[#526176] underline underline-offset-2"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              <p className="text-saat-muted mt-2 text-[10px] leading-snug">
                Save this section to apply primary media changes.
              </p>
            </div>
          </article>

          <article className="border-saat-border rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-5 py-4">
              <h2 className="text-saat-ink text-sm font-semibold">Edit Flow</h2>
            </div>

            <div className="p-5">
              <div className="rounded-lg border border-[#DCE7F7] bg-[#F4F8FE] px-3.5 py-3 text-[10px] leading-relaxed text-[#526176]">
                <div className="text-saat-ink mb-1 text-[11px] font-semibold">Prototype flow</div>
                Preview &rarr; CMS Preview page
                <br />
                Save Changes &rarr; stay on Edit with success state
                <br />
                Replace/View Media &rarr; Media Library or Media Detail
                <br />
                Hide Section &rarr; CMS Sections with Hidden status
                <br />
                Archive Section &rarr; CMS Sections with Archived status
                <br />
                Cancel &rarr; CMS Sections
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
