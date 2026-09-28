'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  Clock,
  Mail,
  MapPin,
  Monitor,
  Phone,
  Smartphone,
  Tablet,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';
import { cn } from '@/lib/utils';

import { fetchCmsSectionById, updateCmsSectionStatus } from '../api/cms-api';
import { isGuidedContactInfoSection } from '../wash/guided-wash-contact-info-sections';
import { isGuidedContactOfficeSection } from '../wash/guided-wash-contact-office-sections';
import { isGuidedHeroSection } from '../wash/guided-wash-hero-sections';
import { isGuidedWaterContactInfoSection } from '../water/guided-water-contact-info-sections';
import { isGuidedWaterContactOfficeSection } from '../water/guided-water-contact-office-sections';
import { isGuidedWaterHeroSection } from '../water/guided-water-hero-sections';
import { normalizeGalleryImages } from '../water/gallery-images';
import { resolveCanonicalWaterSectionKey } from '../water/water-sections';
import { PUBLIC_LINK_OPTIONS } from '../lib/public-link-options';
import type { CmsSectionDetail, LanguageCode } from '../types';
import { isSecondaryButtonPairIncomplete } from '../shared/components/cta-secondary-button-editor';
import { toast } from 'sonner';

const CONTACT_PREVIEW_ICONS = { Phone, Mail, MapPin, Clock } as const;
type ContactPreviewIconName = keyof typeof CONTACT_PREVIEW_ICONS;

function resolveContactPreviewIcon(
  name: unknown,
  fallback: ContactPreviewIconName,
): ContactPreviewIconName {
  return typeof name === 'string' && name in CONTACT_PREVIEW_ICONS
    ? (name as ContactPreviewIconName)
    : fallback;
}

type Device = 'desktop' | 'tablet' | 'mobile';

const DEVICE_WIDTHS: Record<Device, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px',
};

function resolvePublicMediaUrl(rawUrl: string | null | undefined): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');
  return `${baseUrl}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

function mediaThumbSrc(media: CmsSectionDetail['primaryMedia']): string | null {
  return resolvePublicMediaUrl(media?.publicUrl);
}

function firstValidHeroImageUrl(
  contentJson: Record<string, unknown> | null | undefined,
): string | null {
  const images = contentJson?.images;
  if (!Array.isArray(images) || images.length === 0) return null;
  const isNonEmptyString = (value: unknown): value is string =>
    typeof value === 'string' && value.trim() !== '';
  if (!images.every(isNonEmptyString)) return null;
  return images[0];
}

function MediaImagePreview({ src, alt }: { src: string | null; alt: string }) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- dynamic, arbitrary-host media URL not a fit for next/image's remote allowlist.
      <img src={src} alt={alt} className="size-full rounded-xl object-cover" />
    );
  }

  return (
    <svg
      className="size-12 md:size-16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" />
    </svg>
  );
}

function getTitleHighlight(contentJson: Record<string, unknown> | null | undefined): string {
  return typeof contentJson?.titleHighlight === 'string' ? contentJson.titleHighlight : '';
}

function TitleWithHighlight({
  title,
  titleHighlight,
  accentColor,
  emptyLabel,
}: {
  title: string | null;
  titleHighlight: string;
  accentColor: string;
  emptyLabel: ReactNode;
}) {
  return (
    <>
      {title || (!titleHighlight && emptyLabel)}
      {titleHighlight && <span style={{ color: accentColor }}> {titleHighlight}</span>}
    </>
  );
}

export function CmsPreviewContent({ slug, sectionId }: { slug: ProjectSlug; sectionId: string }) {
  const project = PROJECTS[slug];
  const queryClient = useQueryClient();
  const [section, setSection] = useState<CmsSectionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>('desktop');
  const [language, setLanguage] = useState<LanguageCode>('EN');
  const [publishing, setPublishing] = useState(false);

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
        setSection(data);
      } catch (err: unknown) {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load section.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [sectionId, project.code]);

  // A WATER row still saved under an old (pre-rename) sectionKey is the
  // same section as its new-key counterpart until the backend migration
  // has actually run in this environment — canonicalize before dispatching
  // Preview's guided layout, matching what the create-form duplicate check
  // and the edit-form's load path already do. No-ops for WASH and for any
  // already-canonical key.
  const isWaterProject = slug === 'water';
  const previewSectionKey = section
    ? isWaterProject
      ? resolveCanonicalWaterSectionKey(section.sectionKey)
      : section.sectionKey
    : undefined;

  const translation = section?.translations?.find((t) => t.language === language);
  const title = translation?.title ?? null;
  const subtitle = translation?.subtitle ?? null;
  const description = translation?.description ?? null;
  const buttonText = translation?.buttonText ?? null;

  const isReadyToPublish = Boolean(title && title.trim());

  async function handlePublish() {
    if (!section) return;
    setPublishing(true);
    try {
      await updateCmsSectionStatus(sectionId, 'PUBLISHED');
      setSection({ ...section, status: 'PUBLISHED' });
      void queryClient.invalidateQueries({ queryKey: ['cms-sections', project.code] });
      void queryClient.invalidateQueries({ queryKey: ['cms-section-stats', project.code] });
      toast.success('Section published successfully');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to publish.');
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-sm text-[#667085]">Loading preview...</div>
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
        <Link
          href={`/admin/${slug}/cms/${sectionId}`}
          className="transition-colors hover:text-[#44546F]"
        >
          {section.sectionKey}
        </Link>
        <span>&#8250;</span>
        <span className="font-semibold text-[#44546F]">Preview</span>
      </div>

      <div className="mt-2 mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-saat-ink text-[27px] font-bold tracking-tight">CMS Preview</h1>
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
            Review how the {section.sectionType} &mdash; {section.pageKey} section will appear on
            the public website.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            nativeButton={false}
            render={<Link href={`/admin/${slug}/cms/${sectionId}`} />}
            className="text-saat-ink h-10 border-[#CBD3DE] bg-white px-3.5 text-xs font-bold"
          >
            <ArrowLeft className="size-4" />
            Back to Editor
          </Button>
          <Button
            type="button"
            onClick={() => void handlePublish()}
            disabled={publishing || section.status === 'PUBLISHED'}
            className="bg-saat-blue hover:bg-saat-dark h-10 px-3.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check className="size-4" />
            {publishing ? 'Publishing...' : 'Publish'}
          </Button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[10px] border border-[#DFE1E6] bg-white px-3 py-2.5">
        <span className="text-[10px] font-bold text-[#667085]">Preview Device</span>
        <div
          className="flex gap-1 rounded-lg border border-[#DFE1E6] bg-[#F8FAFC] p-0.5"
          role="radiogroup"
          aria-label="Preview device"
        >
          {(
            [
              { value: 'desktop', icon: Monitor, label: 'Desktop' },
              { value: 'tablet', icon: Tablet, label: 'Tablet' },
              { value: 'mobile', icon: Smartphone, label: 'Mobile' },
            ] as const
          ).map(({ value, icon: Icon, label }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={device === value}
              onClick={() => setDevice(value)}
              className={cn(
                'flex items-center gap-1 rounded-[5px] px-2.5 py-1.5 text-[10px] font-semibold transition-colors',
                device === value
                  ? 'bg-white text-[#0052CC] shadow-sm'
                  : 'text-[#667085] hover:text-[#344054]',
              )}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>

        <span className="text-[10px] font-bold text-[#667085]">Language</span>
        <select
          aria-label="Preview language"
          value={language}
          onChange={(e) => setLanguage(e.target.value as LanguageCode)}
          className="border-saat-border text-saat-ink h-[34px] rounded-lg border bg-white px-2.5 text-[10px]"
        >
          <option value="EN">English (EN)</option>
          <option value="KM">Khmer (KM)</option>
        </select>

        <div className="flex-1" />

        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[9px] font-bold',
            isReadyToPublish ? 'bg-[#EAF8F1] text-[#16865C]' : 'bg-[#FEF3E7] text-[#B7791F]',
          )}
        >
          <span
            className={cn(
              'size-1.5 rounded-full',
              isReadyToPublish ? 'bg-[#23A36D]' : 'bg-[#DD9A2B]',
            )}
          />
          {isReadyToPublish ? 'Ready to publish' : `Missing ${language} title`}
        </span>
      </div>

      <div className="rounded-[13px] bg-[#1F2937] p-4 shadow-[0_10px_25px_rgba(23,43,77,.08)]">
        <div
          className="mx-auto overflow-hidden rounded-[10px] bg-white shadow-[0_0_0_1px_rgba(255,255,255,.12)]"
          style={{ maxWidth: DEVICE_WIDTHS[device] }}
        >
          <div
            className="flex h-[42px] items-center gap-1.5 bg-[#F2F4F7] px-3.5"
            style={{ borderBottom: '1px solid #E4E7EC' }}
          >
            <span className="size-2 rounded-full bg-[#D0D5DD]" />
            <span className="size-2 rounded-full bg-[#D0D5DD]" />
            <span className="size-2 rounded-full bg-[#D0D5DD]" />
            <div className="ml-2.5 flex-1 rounded-md border border-[#E4E7EC] bg-white px-2.5 py-1 text-[9px] text-[#667085]">
              https://{project.code.toLowerCase()}.saat.cam/preview/{section.pageKey.toLowerCase()}#
              {section.sectionKey}
            </div>
          </div>

          <div className="flex h-[72px] items-center border-b border-[#EDF0F4] bg-white px-[46px]">
            <div className="flex items-center gap-2.5 text-[15px] font-extrabold text-[#244157]">
              {project.label}
            </div>
            <div className="ml-auto flex gap-6 text-[10px] text-[#5E6C84]">
              {PUBLIC_LINK_OPTIONS[slug].map(({ label }) => (
                <span
                  key={label}
                  className={label === section.pageKey ? 'font-bold text-[#0052CC]' : ''}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          <SectionTypePreview
            sectionType={section.sectionType}
            sectionKey={previewSectionKey}
            slug={slug}
            project={project}
            title={title}
            subtitle={subtitle}
            description={description}
            buttonText={buttonText}
            contentJson={translation?.contentJson}
            primaryMedia={section.primaryMedia}
          />
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between rounded-lg border border-[#DFE1E6] bg-white px-3.5 py-3">
        <div className="flex items-center gap-5 text-[10px] text-[#667085]">
          <span>
            <strong className="text-[#344054]">Section:</strong> {section.sectionType} &mdash;{' '}
            {section.pageKey}
          </span>
          <span>
            <strong className="text-[#344054]">Status:</strong> {section.status}
          </span>
          <span>
            <strong className="text-[#344054]">Language:</strong>{' '}
            {language === 'EN' ? 'English' : 'Khmer'}
          </span>
          <span>
            <strong className="text-[#344054]">Device:</strong>{' '}
            {device.charAt(0).toUpperCase() + device.slice(1)}
          </span>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[9px] font-bold',
            isReadyToPublish ? 'bg-[#EAF8F1] text-[#16865C]' : 'bg-[#FEF3E7] text-[#B7791F]',
          )}
        >
          <span
            className={cn(
              'size-1.5 rounded-full',
              isReadyToPublish ? 'bg-[#23A36D]' : 'bg-[#DD9A2B]',
            )}
          />
          {isReadyToPublish ? 'Validation passed' : 'Validation incomplete'}
        </span>
      </div>

      <div className="mt-3.5 rounded-lg border border-dashed border-[#CAD2DE] bg-[#FAFBFC] px-3 py-2.5 text-[10px] leading-relaxed text-[#6B778C]">
        <strong className="text-[#44546F]">Prototype flow:</strong>
        Back to Editor &rarr; Edit CMS Section &middot; Publish &rarr; success state then CMS
        Sections &middot; Desktop/Tablet/Mobile &rarr; device preview variants &middot;
        English/Khmer &rarr; language preview variants.
      </div>
    </div>
  );
}

type SectionTypePreviewProps = {
  sectionType: string;
  sectionKey?: string;
  /** WASH and WATER reuse the same sectionKey strings (e.g. "about-hero") for differently-shaped sections, so the Hero-shaped-fields check below must be scoped to this project rather than matching either project's guided-Hero set. */
  slug?: ProjectSlug;
  project: { label: string; accent: string };
  title: string | null;
  subtitle: string | null;
  description: string | null;
  buttonText: string | null;
  contentJson: Record<string, unknown> | null | undefined;
  primaryMedia: CmsSectionDetail['primaryMedia'];
};

export function SectionTypePreview({
  sectionType,
  sectionKey,
  slug,
  project,
  title,
  subtitle,
  description,
  buttonText,
  contentJson,
  primaryMedia,
}: SectionTypePreviewProps) {
  const badge = (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F7FA] px-2.5 py-1.5 text-[9px] font-extrabold tracking-wide text-[#007F95]">
      <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
      {project.label.toUpperCase()}
    </span>
  );

  const emptyLabel = <span className="text-[#98A2B3] italic">Not set</span>;

  switch (sectionType.toUpperCase()) {
    case 'HERO': {
      const heroImageSrc =
        resolvePublicMediaUrl(firstValidHeroImageUrl(contentJson)) ?? mediaThumbSrc(primaryMedia);

      // WASH and WATER both use "about-hero"/"contact-hero" sectionKeys for
      // differently-shaped sections, so this must resolve against the
      // current project's own guided-Hero set, not either project's
      // unconditionally — otherwise widening WATER's set (or WASH's, later)
      // would leak Hero-shaped fields into the other project's section
      // sharing that key. Falls back to checking both sets when no `slug`
      // is given (existing callers that don't have project context).
      const isHeroEditorSection = Boolean(
        sectionKey &&
        (slug === 'water'
          ? isGuidedWaterHeroSection(sectionKey)
          : slug === 'wash'
            ? isGuidedHeroSection(sectionKey)
            : isGuidedHeroSection(sectionKey) || isGuidedWaterHeroSection(sectionKey)),
      );

      const rawTrustItems = isHeroEditorSection ? contentJson?.trustItems : undefined;
      const trustItems =
        Array.isArray(rawTrustItems) &&
        rawTrustItems.length > 0 &&
        rawTrustItems.every((item) => typeof item === 'string' && item.trim() !== '')
          ? (rawTrustItems as string[])
          : [];

      const rawStats =
        isHeroEditorSection && Array.isArray(contentJson?.stats) ? contentJson!.stats : [];
      const stats = rawStats.filter(
        (item): item is Record<string, string> =>
          item != null && typeof item === 'object' && !Array.isArray(item),
      );

      const heroSecondaryButtonText =
        isHeroEditorSection && typeof contentJson?.secondaryButtonText === 'string'
          ? contentJson.secondaryButtonText
          : '';
      const heroSecondaryButtonUrl =
        isHeroEditorSection && typeof contentJson?.secondaryButtonUrl === 'string'
          ? contentJson.secondaryButtonUrl
          : '';
      const showHeroSecondaryButton =
        heroSecondaryButtonText.trim() !== '' &&
        !isSecondaryButtonPairIncomplete(heroSecondaryButtonText, heroSecondaryButtonUrl);

      return (
        <section
          className="flex min-h-[430px] flex-col items-center gap-8 bg-gradient-to-br from-[#E8F8FB] via-[#F8FCFD] to-[#D9F4F0] px-6 py-10 md:grid md:px-[54px] md:py-[52px]"
          style={{ gridTemplateColumns: '.55fr .45fr' }}
        >
          <div className="w-full">
            {badge}
            <h2 className="mt-4 text-[24px] leading-[1.12] tracking-tight text-[#173A52] md:text-[38px]">
              {title || emptyLabel}
            </h2>
            {subtitle && (
              <p className="mt-3 max-w-[560px] text-[13px] font-medium text-[#3D5066] md:text-[15px]">
                {subtitle}
              </p>
            )}
            {description && (
              <p className="mt-3 max-w-[560px] text-[12px] leading-[1.7] text-[#5D6B82] md:text-[13px]">
                {description}
              </p>
            )}
            {(buttonText || showHeroSecondaryButton) && (
              <div className="mt-5 flex items-center gap-2.5">
                {buttonText && (
                  <span className="rounded-lg bg-[#0052CC] px-4 py-2.5 text-[10px] font-bold text-white">
                    {buttonText}
                  </span>
                )}
                {showHeroSecondaryButton && (
                  <span className="rounded-lg border border-[#0052CC] px-4 py-2.5 text-[10px] font-bold text-[#0052CC]">
                    {heroSecondaryButtonText}
                  </span>
                )}
              </div>
            )}
            {trustItems.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {trustItems.map((item, i) => (
                  <span
                    key={i}
                    className="rounded-full bg-white/70 px-2.5 py-1 text-[9px] font-semibold text-[#173A52]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}
            {stats.length > 0 && (
              <div className="mt-5 grid grid-cols-3 gap-3">
                {stats.map((stat, i) => (
                  <div key={i}>
                    <div className="text-[13px] font-extrabold text-[#173A52]">
                      {typeof stat.title === 'string' && stat.title ? stat.title : `Stat ${i + 1}`}
                    </div>
                    <div className="text-[10px] font-medium text-[#3D5066]">
                      {typeof stat.description === 'string' ? stat.description : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex h-[200px] w-full items-center justify-center overflow-hidden rounded-xl bg-white/60 text-[#98A2B3] md:h-[260px]">
            <MediaImagePreview src={heroImageSrc} alt={title || 'Hero image'} />
          </div>
        </section>
      );
    }

    case 'ABOUT': {
      const rawDescriptions = Array.isArray(contentJson?.descriptions)
        ? contentJson!.descriptions
        : [];
      const descriptions = rawDescriptions.filter(
        (item): item is string => typeof item === 'string' && item.length > 0,
      );
      const rawCards = Array.isArray(contentJson?.cards) ? contentJson!.cards : [];
      const cards = rawCards.filter(
        (item): item is Record<string, string> =>
          item != null && typeof item === 'object' && !Array.isArray(item),
      );
      const hasWhoWeAreShape = Boolean(descriptions.length > 0 || cards.length > 0);

      return (
        <section className="bg-white px-6 py-10 md:px-[54px] md:py-[52px]">
          <div
            className="flex min-h-[300px] flex-col items-center gap-8 md:grid"
            style={{ gridTemplateColumns: '.55fr .45fr' }}
          >
            <div>
              {badge}
              <h2 className="mt-4 text-[24px] leading-[1.15] tracking-tight text-[#173A52] md:text-[32px]">
                {title || emptyLabel}
              </h2>
              {subtitle && (
                <p className="mt-2 text-[13px] font-medium text-[#3D5066] md:text-[14px]">
                  {subtitle}
                </p>
              )}
              {description && (
                <p className="mt-3 max-w-[500px] text-[12px] leading-[1.7] text-[#5D6B82] md:text-[13px]">
                  {description}
                </p>
              )}
              {descriptions.map((paragraph, i) => (
                <p
                  key={i}
                  className="mt-3 max-w-[500px] text-[12px] leading-[1.7] text-[#5D6B82] md:text-[13px]"
                >
                  {paragraph}
                </p>
              ))}
            </div>
            <div className="flex h-[200px] items-center justify-center overflow-hidden rounded-xl bg-[#F2F4F7] text-[#98A2B3] md:h-[260px]">
              <MediaImagePreview
                src={mediaThumbSrc(primaryMedia)}
                alt={primaryMedia?.originalFilename ?? ''}
              />
            </div>
          </div>

          {hasWhoWeAreShape && (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {cards.length > 0 ? (
                cards.map((card, i) => (
                  <div key={i} className="rounded-xl border border-[#E3E8EE] bg-white p-5">
                    <div className="mb-2 size-8 rounded-lg bg-[#EAF8F1]" />
                    <div className="text-[12px] font-semibold text-[#344054]">
                      {typeof card.title === 'string' && card.title ? card.title : `Card ${i + 1}`}
                    </div>
                    <div className="mt-1 text-[10px] leading-[1.5] text-[#7B8797]">
                      {typeof card.description === 'string' ? card.description : ''}
                    </div>
                  </div>
                ))
              ) : (
                <p className="col-span-full text-[11px] text-[#98A2B3] italic">
                  No cards in contentJson. Add a cards array to populate.
                </p>
              )}
            </div>
          )}
        </section>
      );
    }

    case 'INTRODUCTION':
      return (
        <section
          className="flex min-h-[380px] flex-col items-center gap-8 bg-gradient-to-br from-[#F8FAFC] via-[#F0F4FF] to-[#E8F0FE] px-6 py-10 md:grid md:px-[54px] md:py-[52px]"
          style={{ gridTemplateColumns: '.45fr .55fr' }}
        >
          <div className="flex h-[200px] w-full items-center justify-center overflow-hidden rounded-xl bg-[#E3E8EE] text-[#98A2B3] md:h-[240px]">
            <MediaImagePreview
              src={mediaThumbSrc(primaryMedia)}
              alt={primaryMedia?.originalFilename ?? ''}
            />
          </div>
          <div>
            {badge}
            <h2 className="mt-4 text-[24px] leading-[1.15] tracking-tight text-[#173A52] md:text-[32px]">
              {title || emptyLabel}
            </h2>
            {subtitle && (
              <p className="mt-2 text-[13px] font-medium text-[#3D5066] md:text-[14px]">
                {subtitle}
              </p>
            )}
            {description && (
              <p className="mt-3 max-w-[500px] text-[12px] leading-[1.7] text-[#5D6B82] md:text-[13px]">
                {description}
              </p>
            )}
            {buttonText && (
              <span className="mt-4 inline-block rounded-lg bg-[#0052CC] px-4 py-2.5 text-[10px] font-bold text-white">
                {buttonText}
              </span>
            )}
          </div>
        </section>
      );

    case 'CARDS': {
      const rawProductIds = contentJson?.productIds;
      if (Array.isArray(rawProductIds)) {
        const productIds = rawProductIds.filter(
          (id): id is string => typeof id === 'string' && id.trim() !== '',
        );
        return (
          <section className="bg-[#F8FAFC] px-6 py-10 md:px-[54px] md:py-[52px]">
            {badge}
            <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
              {title || emptyLabel}
            </h2>
            {subtitle && (
              <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
              {productIds.length > 0 ? (
                productIds.map((id, i) => (
                  <span
                    key={i}
                    className="rounded-full border border-[#E3E8EE] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#344054]"
                  >
                    {id}
                  </span>
                ))
              ) : (
                <p className="text-[11px] text-[#98A2B3] italic">
                  No product IDs in contentJson. Add a productIds array to populate.
                </p>
              )}
            </div>
          </section>
        );
      }

      const cardsKey = sectionKey === 'home-about' ? 'features' : 'items';
      const rawItems = Array.isArray(contentJson?.[cardsKey]) ? contentJson![cardsKey] : [];
      const items = rawItems.filter(
        (item): item is Record<string, string> =>
          item != null && typeof item === 'object' && !Array.isArray(item),
      );
      return (
        <section className="bg-[#F8FAFC] px-6 py-10 md:px-[54px] md:py-[52px]">
          {badge}
          <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
            {title || emptyLabel}
          </h2>
          {subtitle && <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {items.length > 0 ? (
              items.map((item, i) => (
                <div key={i} className="rounded-xl border border-[#E3E8EE] bg-white p-5">
                  {typeof item.letter === 'string' && item.letter ? (
                    <div className="mb-2 flex size-8 items-center justify-center rounded-lg bg-[#EAF8F1] text-[11px] font-bold text-[#16865C]">
                      {item.letter}
                    </div>
                  ) : (
                    <div className="mb-2 size-8 rounded-lg bg-[#EAF8F1]" />
                  )}
                  <div className="text-[12px] font-semibold text-[#344054]">
                    {typeof item.title === 'string' && item.title ? item.title : `Card ${i + 1}`}
                  </div>
                  <div className="mt-1 text-[10px] leading-[1.5] text-[#7B8797]">
                    {typeof item.description === 'string' ? item.description : ''}
                  </div>
                </div>
              ))
            ) : (
              <p className="col-span-full text-[11px] text-[#98A2B3] italic">
                No cards in contentJson. Add {cardsKey} array to populate.
              </p>
            )}
          </div>
        </section>
      );
    }

    case 'FEATURES': {
      const rawItems = Array.isArray(contentJson?.items)
        ? contentJson!.items
        : Array.isArray(contentJson?.steps)
          ? contentJson!.steps
          : [];
      const items = rawItems.filter(
        (item): item is Record<string, string> =>
          item != null && typeof item === 'object' && !Array.isArray(item),
      );
      return (
        <section className="bg-[#F8FAFC] px-6 py-10 md:px-[54px] md:py-[52px]">
          {badge}
          <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
            <TitleWithHighlight
              title={title}
              titleHighlight={getTitleHighlight(contentJson)}
              accentColor={project.accent}
              emptyLabel={emptyLabel}
            />
          </h2>
          {subtitle && <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {items.length > 0 ? (
              items.map((item, i) => (
                <div key={i} className="rounded-xl border border-[#E3E8EE] bg-white p-5">
                  <div className="mb-2 size-8 rounded-lg bg-[#EAF8F1]" />
                  <div className="text-[12px] font-semibold text-[#344054]">
                    {typeof item.title === 'string' && item.title ? item.title : `Item ${i + 1}`}
                  </div>
                  <div className="mt-1 text-[10px] leading-[1.5] text-[#7B8797]">
                    {typeof item.description === 'string' ? item.description : ''}
                  </div>
                </div>
              ))
            ) : (
              <p className="col-span-full text-[11px] text-[#98A2B3] italic">
                No items in contentJson. Add an items or steps array to populate.
              </p>
            )}
          </div>
        </section>
      );
    }

    case 'FAQ': {
      const rawFaqs = Array.isArray(contentJson?.faqs) ? contentJson!.faqs : [];
      const faqs = rawFaqs.filter(
        (f): f is { question: string; answer: string } =>
          f != null && typeof f === 'object' && !Array.isArray(f),
      );
      return (
        <section className="bg-white px-6 py-10 md:px-[54px] md:py-[52px]">
          {badge}
          <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
            {title || emptyLabel}
          </h2>
          {subtitle && <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>}
          <div className="mt-6 space-y-3">
            {faqs.length > 0 ? (
              faqs.map((faq, i) => (
                <div key={i} className="rounded-lg border border-[#E3E8EE] bg-[#FBFCFD] p-4">
                  <div className="text-[12px] font-semibold text-[#344054]">
                    {typeof faq.question === 'string' && faq.question
                      ? faq.question
                      : `Question ${i + 1}`}
                  </div>
                  <div className="mt-1 text-[10px] leading-[1.6] text-[#7B8797]">
                    {typeof faq.answer === 'string' ? faq.answer : ''}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[11px] text-[#98A2B3] italic">
                No FAQs in contentJson. Add a faqs array to populate.
              </p>
            )}
          </div>
        </section>
      );
    }

    case 'CONTACT': {
      if (
        sectionKey &&
        (isGuidedContactInfoSection(sectionKey) || isGuidedWaterContactInfoSection(sectionKey))
      ) {
        const rawItems = Array.isArray(contentJson?.items) ? contentJson!.items : [];
        const items = rawItems.filter(
          (item): item is Record<string, unknown> =>
            item != null && typeof item === 'object' && !Array.isArray(item),
        );

        return (
          <section className="bg-white px-6 py-10 md:px-[54px] md:py-[52px]">
            {badge}
            <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
              {title || emptyLabel}
            </h2>
            {subtitle && (
              <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>
            )}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              {items.length > 0 ? (
                items.map((item, i) => {
                  const Icon = CONTACT_PREVIEW_ICONS[resolveContactPreviewIcon(item.icon, 'Phone')];
                  const action = typeof item.action === 'string' ? item.action : '';
                  return (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-xl border border-[#E3E8EE] bg-white p-5"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EAF8F1] text-[#16865C]">
                        <Icon className="size-4" />
                      </span>
                      <div>
                        <div className="text-[12px] font-semibold text-[#344054]">
                          {typeof item.title === 'string' && item.title
                            ? item.title
                            : `Item ${i + 1}`}
                        </div>
                        <div className="mt-0.5 text-[10px] font-medium text-[#5D6B82]">
                          {typeof item.value === 'string' ? item.value : ''}
                        </div>
                        <div className="mt-1 text-[10px] leading-[1.5] text-[#7B8797]">
                          {typeof item.description === 'string' ? item.description : ''}
                        </div>
                        {action && (
                          <div className="mt-1.5 text-[10px] font-bold text-[#0052CC]">
                            {action}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="col-span-full text-[11px] text-[#98A2B3] italic">
                  No contact items in contentJson. Add an items array to populate.
                </p>
              )}
            </div>
          </section>
        );
      }

      if (
        sectionKey &&
        (isGuidedContactOfficeSection(sectionKey) || isGuidedWaterContactOfficeSection(sectionKey))
      ) {
        const rawDetails = Array.isArray(contentJson?.details) ? contentJson!.details : [];
        const details = rawDetails.filter(
          (detail): detail is Record<string, unknown> =>
            detail != null && typeof detail === 'object' && !Array.isArray(detail),
        );
        const mapQuery = typeof contentJson?.mapQuery === 'string' ? contentJson.mapQuery : '';
        const directionsUrl =
          typeof contentJson?.directionsUrl === 'string' ? contentJson.directionsUrl : '';
        const addressLine1 =
          typeof contentJson?.addressLine1 === 'string' ? contentJson.addressLine1 : '';
        const addressLine2 =
          typeof contentJson?.addressLine2 === 'string' ? contentJson.addressLine2 : '';
        // Same embed URL construction as saatwash-fe's Contact.tsx — Preview
        // never generates or stores this, only builds it transiently to render.
        const mapEmbedSrc = mapQuery
          ? `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`
          : null;

        return (
          <section className="grid min-h-[400px] grid-cols-1 gap-8 bg-white px-6 py-10 md:grid-cols-2 md:px-[54px] md:py-[52px]">
            <div>
              {badge}
              <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
                {title || emptyLabel}
              </h2>
              {subtitle && (
                <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>
              )}
              {(addressLine1 || addressLine2) && (
                <p className="mt-2 text-[11px] leading-[1.6] text-[#5D6B82]">
                  {addressLine1}
                  {addressLine1 && addressLine2 && <br />}
                  {addressLine2}
                </p>
              )}
              <h3 className="mt-5 text-[11px] font-bold text-[#344054]">Office Details</h3>
              <div className="mt-2 space-y-3">
                {details.length > 0 ? (
                  details.map((detail, i) => {
                    const Icon =
                      CONTACT_PREVIEW_ICONS[resolveContactPreviewIcon(detail.icon, 'MapPin')];
                    const lines = Array.isArray(detail.lines)
                      ? detail.lines.filter((line): line is string => typeof line === 'string')
                      : [];
                    return (
                      <div key={i} className="flex items-start gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EAF8F1] text-[#16865C]">
                          <Icon className="size-4" />
                        </span>
                        <div>
                          <div className="text-[11px] font-semibold text-[#344054]">
                            {typeof detail.title === 'string' && detail.title
                              ? detail.title
                              : `Office Detail ${i + 1}`}
                          </div>
                          {lines.map((line, lineIndex) => (
                            <p key={lineIndex} className="mt-0.5 text-[10px] text-[#7B8797]">
                              {line}
                            </p>
                          ))}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-[11px] text-[#98A2B3] italic">
                    No office details in contentJson. Add a details array to populate.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex h-[220px] w-full flex-col overflow-hidden rounded-xl border border-[#E3E8EE] bg-[#F8FAFC] md:h-[260px]">
                {mapEmbedSrc ? (
                  <iframe
                    title="Map preview"
                    src={mapEmbedSrc}
                    className="size-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-4 text-center">
                    <span className="text-[10px] font-semibold text-[#344054]">Map Query</span>
                    <span className="text-[10px] text-[#98A2B3] italic">Not set</span>
                  </div>
                )}
              </div>
              {directionsUrl && (
                <span className="inline-flex items-center justify-center rounded-lg bg-[#0052CC] px-4 py-2.5 text-center text-[10px] font-bold text-white">
                  Get Directions
                </span>
              )}
            </div>
          </section>
        );
      }

      const email = typeof contentJson?.email === 'string' ? contentJson.email : null;
      const phone = typeof contentJson?.phone === 'string' ? contentJson.phone : null;
      const address = typeof contentJson?.address === 'string' ? contentJson.address : null;
      return (
        <section
          className="flex min-h-[400px] flex-col items-center gap-8 bg-gradient-to-br from-[#F0F4FF] via-[#F8FAFC] to-[#E8F0FE] px-6 py-10 md:grid md:px-[54px] md:py-[52px]"
          style={{ gridTemplateColumns: '1fr 1fr' }}
        >
          <div>
            {badge}
            <h2 className="mt-4 text-[24px] leading-[1.15] tracking-tight text-[#173A52] md:text-[32px]">
              {title || emptyLabel}
            </h2>
            {subtitle && (
              <p className="mt-2 text-[13px] font-medium text-[#3D5066] md:text-[14px]">
                {subtitle}
              </p>
            )}
            {description && (
              <p className="mt-3 max-w-[400px] text-[12px] leading-[1.7] text-[#5D6B82] md:text-[13px]">
                {description}
              </p>
            )}
          </div>
          <div className="w-full space-y-4 rounded-xl border border-[#E3E8EE] bg-white p-6">
            {[
              { icon: '✉', label: 'Email', value: email },
              { icon: '☎', label: 'Phone', value: phone },
              { icon: '◎', label: 'Address', value: address },
            ].map((item) => (
              <div key={item.label} className="flex items-start gap-3">
                <span className="mt-0.5 text-[14px]">{item.icon}</span>
                <div>
                  <div className="text-[10px] font-semibold text-[#344054]">{item.label}</div>
                  <div className="text-[11px] text-[#5D6B82]">
                    {item.value || <span className="text-[#98A2B3] italic">Not set</span>}
                  </div>
                </div>
              </div>
            ))}
            {buttonText && (
              <span className="mt-2 inline-block rounded-lg bg-[#0052CC] px-4 py-2.5 text-[10px] font-bold text-white">
                {buttonText}
              </span>
            )}
          </div>
        </section>
      );
    }

    case 'STATS': {
      // IMPACT_STATS (ImpactStatsEditor) is currently the only STATS
      // section: {title2, coverage, closing, stats:[...]} — field names
      // match ImpactSection.tsx's own contentJson reads directly (not the
      // generic titleHighlight/coverageText/closingText convention used
      // elsewhere), so this branch reads them directly rather than via
      // getTitleHighlight.
      const rawStats = Array.isArray(contentJson?.stats) ? contentJson!.stats : [];
      const stats = rawStats.filter(
        (item): item is Record<string, string> =>
          item != null && typeof item === 'object' && !Array.isArray(item),
      );
      const title2 = typeof contentJson?.title2 === 'string' ? contentJson.title2 : '';
      const coverageText = typeof contentJson?.coverage === 'string' ? contentJson.coverage : '';
      const closingText = typeof contentJson?.closing === 'string' ? contentJson.closing : '';

      return (
        <section className="bg-white px-6 py-10 md:px-[54px] md:py-[52px]">
          {badge}
          <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
            <TitleWithHighlight
              title={title}
              titleHighlight={title2}
              accentColor={project.accent}
              emptyLabel={emptyLabel}
            />
          </h2>
          {subtitle && <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>}
          {coverageText && (
            <p className="mt-3 max-w-[560px] text-[12px] leading-[1.7] text-[#5D6B82]">
              {coverageText}
            </p>
          )}
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
            {stats.length > 0 ? (
              stats.map((stat, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[#E3E8EE] bg-[#FBFCFD] p-4 text-center"
                >
                  <div className="text-[20px] font-extrabold text-[#173A52]">
                    {typeof stat.value === 'string' && stat.value ? stat.value : `Stat ${i + 1}`}
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-[#344054]">
                    {typeof stat.label === 'string' ? stat.label : ''}
                  </div>
                  <div className="mt-1 text-[10px] leading-[1.5] text-[#7B8797]">
                    {typeof stat.description === 'string' ? stat.description : ''}
                  </div>
                </div>
              ))
            ) : (
              <p className="col-span-full text-[11px] text-[#98A2B3] italic">
                No stats in contentJson. Add a stats array to populate.
              </p>
            )}
          </div>
          {closingText && (
            <p className="mt-4 max-w-[560px] text-[12px] leading-[1.7] text-[#5D6B82]">
              {closingText}
            </p>
          )}
        </section>
      );
    }

    case 'CUSTOM': {
      if (Array.isArray(contentJson?.highlights)) {
        // AboutPreviewEditor: home-about only (matches AboutSection.tsx's
        // own contentJson.highlights read).
        const highlights = contentJson!.highlights.filter(
          (item): item is string => typeof item === 'string' && item.trim() !== '',
        );
        return (
          <section className="bg-white px-6 py-10 md:px-[54px] md:py-[52px]">
            {badge}
            <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
              {title || emptyLabel}
            </h2>
            {subtitle && (
              <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>
            )}
            {description && (
              <p className="mt-3 max-w-[560px] text-[12px] leading-[1.7] text-[#5D6B82]">
                {description}
              </p>
            )}
            <ul className="mt-4 space-y-1.5">
              {highlights.length > 0 ? (
                highlights.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-[12px] text-[#344054]">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#0052CC]" />
                    {item}
                  </li>
                ))
              ) : (
                <p className="text-[11px] text-[#98A2B3] italic">
                  No highlights in contentJson. Add a highlights array to populate.
                </p>
              )}
            </ul>
          </section>
        );
      }

      if (typeof contentJson?.mission === 'string' || typeof contentJson?.vision === 'string') {
        // MissionVisionEditor: about-mission-vision.
        const mission = typeof contentJson?.mission === 'string' ? contentJson.mission : '';
        const vision = typeof contentJson?.vision === 'string' ? contentJson.vision : '';
        const missionTitle =
          typeof contentJson?.missionTitle === 'string' ? contentJson.missionTitle : '';
        const missionLabel =
          typeof contentJson?.missionLabel === 'string' ? contentJson.missionLabel : '';
        const visionTitle =
          typeof contentJson?.visionTitle === 'string' ? contentJson.visionTitle : '';
        const visionLabel =
          typeof contentJson?.visionLabel === 'string' ? contentJson.visionLabel : '';
        return (
          <section className="grid grid-cols-1 gap-6 bg-white px-6 py-10 md:grid-cols-2 md:px-[54px] md:py-[52px]">
            {badge}
            <div className="md:col-span-2">
              <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
                {title || emptyLabel}
              </h2>
            </div>
            <div className="rounded-xl border border-[#E3E8EE] bg-[#FBFCFD] p-5">
              {missionLabel && (
                <div className="text-[9px] font-bold tracking-wide text-[#16865C] uppercase">
                  {missionLabel}
                </div>
              )}
              <div className="mt-1 text-[13px] font-bold text-[#344054]">
                {missionTitle || 'Mission'}
              </div>
              <p className="mt-1.5 text-[12px] leading-[1.6] text-[#5D6B82]">
                {mission || <span className="text-[#98A2B3] italic">Not set</span>}
              </p>
            </div>
            <div className="rounded-xl border border-[#E3E8EE] bg-[#FBFCFD] p-5">
              {visionLabel && (
                <div className="text-[9px] font-bold tracking-wide text-[#16865C] uppercase">
                  {visionLabel}
                </div>
              )}
              <div className="mt-1 text-[13px] font-bold text-[#344054]">
                {visionTitle || 'Vision'}
              </div>
              <p className="mt-1.5 text-[12px] leading-[1.6] text-[#5D6B82]">
                {vision || <span className="text-[#98A2B3] italic">Not set</span>}
              </p>
            </div>
          </section>
        );
      }

      if (Array.isArray(contentJson?.testimonials)) {
        // TestimonialsEditor: TESTIMONIALS — matches TestimonialsSection.tsx's
        // own contentJson.title2 read (not the generic titleHighlight key).
        const testimonials = contentJson!.testimonials.filter(
          (item): item is Record<string, string> =>
            item != null && typeof item === 'object' && !Array.isArray(item),
        );
        const testimonialsTitle2 =
          typeof contentJson?.title2 === 'string' ? contentJson.title2 : '';
        return (
          <section className="bg-white px-6 py-10 md:px-[54px] md:py-[52px]">
            {badge}
            <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
              <TitleWithHighlight
                title={title}
                titleHighlight={testimonialsTitle2}
                accentColor={project.accent}
                emptyLabel={emptyLabel}
              />
            </h2>
            {subtitle && (
              <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>
            )}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {testimonials.length > 0 ? (
                testimonials.map((item, i) => (
                  <div key={i} className="rounded-xl border border-[#E3E8EE] bg-[#FBFCFD] p-4">
                    <p className="text-[11px] leading-[1.6] text-[#344054] italic">
                      &ldquo;{typeof item.message === 'string' ? item.message : ''}&rdquo;
                    </p>
                    <div className="mt-2 text-[10px] font-semibold text-[#173A52]">
                      {typeof item.name === 'string' && item.name ? item.name : `Person ${i + 1}`}
                    </div>
                    <div className="text-[9px] text-[#7B8797]">
                      {typeof item.role === 'string' ? item.role : ''}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-[11px] text-[#98A2B3] italic">
                  No testimonials in contentJson. Add a testimonials array to populate.
                </p>
              )}
            </div>
          </section>
        );
      }

      if (
        Array.isArray(contentJson?.supportedBy) ||
        Array.isArray(contentJson?.strategicPartners)
      ) {
        // PartnersEditor: home-partners, about-partner.
        const groups: { label: string; partners: Record<string, string>[] }[] = [
          {
            label: 'Supported By',
            partners: Array.isArray(contentJson?.supportedBy)
              ? contentJson!.supportedBy.filter(
                  (item): item is Record<string, string> =>
                    item != null && typeof item === 'object' && !Array.isArray(item),
                )
              : [],
          },
          {
            label: 'Strategic Partners',
            partners: Array.isArray(contentJson?.strategicPartners)
              ? contentJson!.strategicPartners.filter(
                  (item): item is Record<string, string> =>
                    item != null && typeof item === 'object' && !Array.isArray(item),
                )
              : [],
          },
        ];
        const partnersClosingText =
          typeof contentJson?.closingText === 'string' ? contentJson.closingText : '';
        // Matches PartnersSection.tsx's own contentJson.title2 read (not the
        // generic titleHighlight key) — closingText itself was NOT renamed.
        const partnersTitle2 = typeof contentJson?.title2 === 'string' ? contentJson.title2 : '';

        return (
          <section className="bg-white px-6 py-10 md:px-[54px] md:py-[52px]">
            {badge}
            <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
              <TitleWithHighlight
                title={title}
                titleHighlight={partnersTitle2}
                accentColor={project.accent}
                emptyLabel={emptyLabel}
              />
            </h2>
            {groups.map((group) => (
              <div key={group.label} className="mt-5">
                <h3 className="text-[11px] font-bold text-[#344054]">{group.label}</h3>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {group.partners.length > 0 ? (
                    group.partners.map((partner, i) => {
                      const logoUrl = typeof partner.logoUrl === 'string' ? partner.logoUrl : '';
                      return (
                        <div
                          key={i}
                          className="rounded-lg border border-[#E3E8EE] bg-[#FBFCFD] p-3 text-center"
                        >
                          <div className="mx-auto mb-2 flex h-10 w-full items-center justify-center overflow-hidden rounded bg-white text-[#98A2B3]">
                            <MediaImagePreview
                              src={resolvePublicMediaUrl(logoUrl)}
                              alt={
                                typeof partner.name === 'string' && partner.name
                                  ? `${partner.name} logo`
                                  : `Partner ${i + 1} logo`
                              }
                            />
                          </div>
                          <div className="text-[10px] font-semibold text-[#344054]">
                            {typeof partner.name === 'string' && partner.name
                              ? partner.name
                              : `Partner ${i + 1}`}
                          </div>
                          {typeof partner.description === 'string' && partner.description && (
                            <div className="mt-0.5 text-[9px] leading-[1.4] text-[#7B8797]">
                              {partner.description}
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="col-span-full text-[10px] text-[#98A2B3] italic">
                      No {group.label.toLowerCase()} yet.
                    </p>
                  )}
                </div>
              </div>
            ))}
            {partnersClosingText && (
              <p className="mt-5 max-w-[560px] text-[12px] leading-[1.7] text-[#5D6B82]">
                {partnersClosingText}
              </p>
            )}
          </section>
        );
      }

      if (Array.isArray(contentJson?.items)) {
        // StandardCardsEditor under a CUSTOM sectionType: about-purpose.
        const items = contentJson!.items.filter(
          (item): item is Record<string, string> =>
            item != null && typeof item === 'object' && !Array.isArray(item),
        );
        return (
          <section className="bg-white px-6 py-10 md:px-[54px] md:py-[52px]">
            {badge}
            <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
              {title || emptyLabel}
            </h2>
            {subtitle && (
              <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>
            )}
            {description && (
              <p className="mt-3 max-w-[560px] text-[12px] leading-[1.7] text-[#5D6B82]">
                {description}
              </p>
            )}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              {items.length > 0 ? (
                items.map((item, i) => (
                  <div key={i} className="rounded-xl border border-[#E3E8EE] bg-white p-5">
                    <div className="mb-2 size-8 rounded-lg bg-[#EAF8F1]" />
                    <div className="text-[12px] font-semibold text-[#344054]">
                      {typeof item.title === 'string' && item.title ? item.title : `Card ${i + 1}`}
                    </div>
                    <div className="mt-1 text-[10px] leading-[1.5] text-[#7B8797]">
                      {typeof item.description === 'string' ? item.description : ''}
                    </div>
                  </div>
                ))
              ) : (
                <p className="col-span-full text-[11px] text-[#98A2B3] italic">
                  No cards in contentJson. Add an items array to populate.
                </p>
              )}
            </div>
          </section>
        );
      }

      if (Array.isArray(contentJson?.images)) {
        // Reuses GalleryEditor's own normalizeGalleryImages() so a legacy
        // plain-string images array (the shape before the object-array
        // rework) renders here the same way it already does in the editor,
        // instead of being silently filtered out.
        const images = normalizeGalleryImages(contentJson!.images);
        const hasAnyImage = images.some((image) => image.image.trim() !== '');
        return (
          <section className="bg-white px-6 py-10 md:px-[54px] md:py-[52px]">
            {badge}
            <h2 className="mt-4 text-[22px] font-bold tracking-tight text-[#173A52] md:text-[30px]">
              {title || emptyLabel}
            </h2>
            {subtitle && (
              <p className="mt-2 text-[12px] text-[#5D6B82] md:text-[13px]">{subtitle}</p>
            )}
            {hasAnyImage ? (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {images.map((image, i) => {
                  const imageTitle = image.title;
                  const imageDescription = image.description;
                  const imageAlt = image.alt || `Gallery image ${i + 1}`;
                  return (
                    <div
                      key={i}
                      className="relative aspect-square overflow-hidden rounded-lg bg-[#F2F4F7]"
                    >
                      <MediaImagePreview src={resolvePublicMediaUrl(image.image)} alt={imageAlt} />
                      {(imageTitle || imageDescription) && (
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                          {imageTitle && (
                            <p className="text-[10px] font-bold text-white">{imageTitle}</p>
                          )}
                          {imageDescription && (
                            <p className="text-[9px] text-white/85">{imageDescription}</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-6 text-[11px] text-[#98A2B3] italic">
                No images in contentJson. Add an images array to populate.
              </p>
            )}
          </section>
        );
      }

      return (
        <section className="flex min-h-[300px] flex-col items-center justify-center gap-3 bg-white px-6 py-10 text-center md:px-[54px] md:py-[52px]">
          {badge}
          <h2 className="mt-4 text-[24px] leading-[1.15] tracking-tight text-[#173A52] md:text-[32px]">
            <TitleWithHighlight
              title={title}
              titleHighlight={getTitleHighlight(contentJson)}
              accentColor={project.accent}
              emptyLabel={emptyLabel}
            />
          </h2>
          {subtitle && (
            <p className="mt-2 max-w-[500px] text-[13px] font-medium text-[#3D5066] md:text-[14px]">
              {subtitle}
            </p>
          )}
          {description && (
            <p className="mt-3 max-w-[500px] text-[12px] leading-[1.7] text-[#5D6B82] md:text-[13px]">
              {description}
            </p>
          )}
          {buttonText && (
            <span className="mt-4 inline-block rounded-lg bg-[#0052CC] px-4 py-2.5 text-[10px] font-bold text-white">
              {buttonText}
            </span>
          )}
        </section>
      );
    }

    case 'CTA': {
      const secondaryButtonText =
        typeof contentJson?.secondaryButtonText === 'string' ? contentJson.secondaryButtonText : '';
      const secondaryButtonUrl =
        typeof contentJson?.secondaryButtonUrl === 'string' ? contentJson.secondaryButtonUrl : '';

      const showSecondaryButton = Boolean(secondaryButtonText.trim() && secondaryButtonUrl.trim());

      return (
        <section className="flex min-h-[250px] items-center justify-center bg-gradient-to-r from-[#0052CC] to-[#003D99] px-6 py-10 text-center md:min-h-[300px] md:px-[54px] md:py-[52px]">
          <div className="max-w-[600px]">
            {badge}
            <h2 className="mt-4 text-[24px] leading-[1.15] font-bold text-white md:text-[34px]">
              <TitleWithHighlight
                title={title}
                titleHighlight={getTitleHighlight(contentJson)}
                accentColor="#B3D4FF"
                emptyLabel={emptyLabel}
              />
            </h2>
            {subtitle && (
              <p className="mt-2 text-[13px] text-[#B3D4FF] md:text-[14px]">{subtitle}</p>
            )}
            {description && (
              <p className="mt-3 text-[12px] leading-[1.7] text-[#D6E8FF] md:text-[13px]">
                {description}
              </p>
            )}
            {(buttonText || showSecondaryButton) && (
              <div className="mt-5 flex items-center justify-center gap-2.5">
                {buttonText && (
                  <span className="inline-block rounded-lg bg-white px-6 py-3 text-[10px] font-bold text-[#0052CC] md:text-[11px]">
                    {buttonText}
                  </span>
                )}
                {showSecondaryButton && (
                  <span className="inline-block rounded-lg border border-white/70 px-6 py-3 text-[10px] font-bold text-white md:text-[11px]">
                    {secondaryButtonText}
                  </span>
                )}
              </div>
            )}
          </div>
        </section>
      );
    }

    default:
      return (
        <section className="flex min-h-[430px] items-center bg-gradient-to-br from-[#E8F8FB] via-[#F8FCFD] to-[#D9F4F0] px-6 py-10 md:px-[54px] md:py-[52px]">
          <div className="w-full">
            {badge}
            <h2 className="mt-4 text-[24px] leading-[1.12] tracking-tight text-[#173A52] md:text-[38px]">
              {title || emptyLabel}
            </h2>
            {subtitle && (
              <p className="mt-3 text-[13px] font-medium text-[#3D5066] md:text-[15px]">
                {subtitle}
              </p>
            )}
            {description && (
              <p className="mt-3 max-w-[600px] text-[12px] leading-[1.7] text-[#5D6B82] md:text-[13px]">
                {description}
              </p>
            )}
            {buttonText && (
              <div className="mt-5 flex items-center gap-2.5">
                <span className="rounded-lg bg-[#0052CC] px-4 py-2.5 text-[10px] font-bold text-white">
                  {buttonText}
                </span>
              </div>
            )}
            {contentJson &&
              typeof contentJson === 'object' &&
              Object.keys(contentJson).length > 0 && (
                <div className="mt-6 max-w-[600px] rounded-lg border border-[#E3E8EE] bg-white p-4">
                  <div className="mb-2 text-[9px] font-semibold text-[#344054]">contentJson</div>
                  <pre className="max-h-[120px] overflow-auto text-[9px] leading-relaxed text-[#5D6B82]">
                    {JSON.stringify(contentJson, null, 2)}
                  </pre>
                </div>
              )}
          </div>
        </section>
      );
  }
}
