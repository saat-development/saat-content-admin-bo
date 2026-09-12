'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Monitor, Smartphone, Tablet } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';
import { cn } from '@/lib/utils';

import { fetchCmsSectionById, updateCmsSectionStatus } from '../api/cms-api';
import { PUBLIC_LINK_OPTIONS } from '../lib/public-link-options';
import type { CmsSectionDetail, LanguageCode } from '../types';
import { toast } from 'sonner';

type Device = 'desktop' | 'tablet' | 'mobile';

const DEVICE_WIDTHS: Record<Device, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px',
};

function mediaThumbSrc(media: CmsSectionDetail['primaryMedia']): string | null {
  const rawUrl = media?.publicUrl?.trim();
  if (!rawUrl) return null;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;

  const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');
  return `${baseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

function PrimaryMediaPreview({ media }: { media: CmsSectionDetail['primaryMedia'] }) {
  const src = mediaThumbSrc(media);

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- dynamic, arbitrary-host media URL not a fit for next/image's remote allowlist.
      <img
        src={src}
        alt={media?.originalFilename ?? ''}
        className="size-full rounded-xl object-cover"
      />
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

  const translation = section?.translations?.find((t) => t.language === language);
  const title = translation?.title ?? null;
  const subtitle = translation?.subtitle ?? null;
  const description = translation?.description ?? null;
  const buttonText = translation?.buttonText ?? null;
  // A minimal, honest readiness signal for the badges below — a section
  // with no title in the language being previewed isn't actually ready,
  // whatever the rest of this mock UI implies.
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
  project: { label: string; accent: string };
  title: string | null;
  subtitle: string | null;
  description: string | null;
  buttonText: string | null;
  contentJson: Record<string, unknown> | null | undefined;
  primaryMedia: CmsSectionDetail['primaryMedia'];
};

function SectionTypePreview({
  sectionType,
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

  switch (sectionType) {
    case 'Hero':
      return (
        <section className="flex min-h-[430px] items-center bg-gradient-to-br from-[#E8F8FB] via-[#F8FCFD] to-[#D9F4F0] px-6 py-10 md:px-[54px] md:py-[52px]">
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
            {buttonText && (
              <div className="mt-5 flex items-center gap-2.5">
                <span className="rounded-lg bg-[#0052CC] px-4 py-2.5 text-[10px] font-bold text-white">
                  {buttonText}
                </span>
              </div>
            )}
          </div>
        </section>
      );

    case 'About':
      return (
        <section
          className="flex min-h-[400px] flex-col items-center gap-8 bg-white px-6 py-10 md:grid md:px-[54px] md:py-[52px]"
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
          </div>
          <div className="flex h-[200px] items-center justify-center overflow-hidden rounded-xl bg-[#F2F4F7] text-[#98A2B3] md:h-[260px]">
            <PrimaryMediaPreview media={primaryMedia} />
          </div>
        </section>
      );

    case 'Introduction':
      return (
        <section
          className="flex min-h-[380px] flex-col items-center gap-8 bg-gradient-to-br from-[#F8FAFC] via-[#F0F4FF] to-[#E8F0FE] px-6 py-10 md:grid md:px-[54px] md:py-[52px]"
          style={{ gridTemplateColumns: '.45fr .55fr' }}
        >
          <div className="flex h-[200px] w-full items-center justify-center overflow-hidden rounded-xl bg-[#E3E8EE] text-[#98A2B3] md:h-[240px]">
            <PrimaryMediaPreview media={primaryMedia} />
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

    case 'Cards': {
      const rawItems = Array.isArray(contentJson?.items) ? contentJson!.items : [];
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
                No cards in contentJson. Add items array to populate.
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

    case 'Contact': {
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

    case 'CTA':
      return (
        <section className="flex min-h-[250px] items-center justify-center bg-gradient-to-r from-[#0052CC] to-[#003D99] px-6 py-10 text-center md:min-h-[300px] md:px-[54px] md:py-[52px]">
          <div className="max-w-[600px]">
            {badge}
            <h2 className="mt-4 text-[24px] leading-[1.15] font-bold text-white md:text-[34px]">
              {title || emptyLabel}
            </h2>
            {subtitle && (
              <p className="mt-2 text-[13px] text-[#B3D4FF] md:text-[14px]">{subtitle}</p>
            )}
            {description && (
              <p className="mt-3 text-[12px] leading-[1.7] text-[#D6E8FF] md:text-[13px]">
                {description}
              </p>
            )}
            {buttonText && (
              <span className="mt-5 inline-block rounded-lg bg-white px-6 py-3 text-[10px] font-bold text-[#0052CC] md:text-[11px]">
                {buttonText}
              </span>
            )}
          </div>
        </section>
      );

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
