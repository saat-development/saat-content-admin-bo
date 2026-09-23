'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ProjectSlug } from '@/lib/projects';

import { isGuidedAboutPreviewSection } from '../../water/guided-water-about-preview-sections';
import { isGuidedWaterGallerySection } from '../../water/guided-water-gallery-sections';
import { isGuidedWaterMissionVisionSection } from '../../water/guided-water-mission-vision-sections';
import { isGuidedFeaturedProductsSection } from '../../water/guided-water-featured-products-sections';
import { isGuidedHowItWorksSection } from '../../water/guided-water-how-it-works-sections';
import { isGuidedImpactStatsSection } from '../../water/guided-water-impact-stats-sections';
import { isGuidedTestimonialsSection } from '../../water/guided-water-testimonials-sections';
import { isGuidedPartnersSection } from '../../water/guided-water-partners-sections';
import { isGuidedVendingLocatorSection } from '../../water/guided-water-vending-locator-sections';
import { isGuidedHomeCtaSection } from '../../water/guided-water-home-cta-sections';
import { isGuidedWaterHeroSection } from '../../water/guided-water-hero-sections';
import { isGuidedWhoWeAreSection } from '../../water/guided-water-who-we-are-sections';
import { isGuidedContactInfoSection } from '../../wash/guided-wash-contact-info-sections';
import { isGuidedContactOfficeSection } from '../../wash/guided-wash-contact-office-sections';
import { isGuidedCtaSection } from '../../wash/guided-wash-cta-sections';
import { isGuidedFaqSection } from '../../wash/guided-wash-faq-sections';
import { isGuidedHeroSection } from '../../wash/guided-wash-hero-sections';
import { isGuidedWaterContactInfoSection } from '../../water/guided-water-contact-info-sections';
import { isGuidedWaterContactOfficeSection } from '../../water/guided-water-contact-office-sections';
import { getStandardCardSectionConfig } from '../../wash/wash-standard-card-sections';
import { isTextOnlySection } from '../../wash/text-only-sections';
import { getWaterStandardCardSectionConfig } from '../../water/water-standard-card-sections';
import { isWaterTextOnlySection } from '../../water/text-only-sections';
import { AboutPreviewEditor } from '../../water/components/about-preview-editor';
import { WhoWeAreEditor } from '../../water/components/who-we-are-editor';
import { GalleryEditor } from '../../water/components/gallery-editor';
import { MissionVisionEditor } from '../../water/components/mission-vision-editor';
import { FeaturedProductsEditor } from '../../water/components/featured-products-editor';
import { HowItWorksEditor } from '../../water/components/how-it-works-editor';
import { ImpactStatsEditor } from '../../water/components/impact-stats-editor';
import { TestimonialsEditor } from '../../water/components/testimonials-editor';
import { PartnersEditor } from '../../water/components/partners-editor';
import { VendingLocatorEditor } from '../../water/components/vending-locator-editor';
import { HomeCtaEditor } from '../../water/components/home-cta-editor';
import { WaterHeroEditor } from '../../water/components/water-hero-editor';
import { ContactInfoEditor } from './contact-info-editor';
import { ContactOfficeEditor } from './contact-office-editor';
import { CtaSecondaryButtonEditor } from './cta-secondary-button-editor';
import { FaqEditor } from '../../wash/components/faq-editor';
import { HeroEditor } from '../../wash/components/hero-editor';
import { StandardCardsEditor } from './standard-cards-editor';

type FieldConfig = { key: string; label: string; placeholder: string; multiline: boolean };
type Kind = 'faq' | 'cards' | 'raw';

const FAQ_FIELDS: FieldConfig[] = [
  {
    key: 'question',
    label: 'Question',
    placeholder: 'e.g. How often should I replace the filter?',
    multiline: false,
  },
  {
    key: 'answer',
    label: 'Answer',
    placeholder: 'e.g. Every 3 months under normal use.',
    multiline: true,
  },
];

const CARD_FIELDS: FieldConfig[] = [
  { key: 'title', label: 'Title', placeholder: 'e.g. Fast Installation', multiline: false },
  {
    key: 'description',
    label: 'Description',
    placeholder: 'e.g. Set up in under 30 minutes.',
    multiline: true,
  },
];

function detectKind(sectionType: string): Kind {
  if (sectionType === 'FAQ') return 'faq';
  if (sectionType === 'Cards') return 'cards';
  return 'raw';
}

function jsonKeyForKind(kind: Exclude<Kind, 'raw'>): 'faqs' | 'items' {
  return kind === 'faq' ? 'faqs' : 'items';
}

/** True when the stored value is empty, or already the guided {[key]:[...]} shape for this kind. */
function isGuidedShape(value: string, kind: Exclude<Kind, 'raw'>): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      Array.isArray((parsed as Record<string, unknown>)[jsonKeyForKind(kind)])
    );
  } catch {
    return false;
  }
}

type ParsedRoot = {
  items: Record<string, string>[];
  rest: Record<string, unknown>;
};

function parseRoot(value: string, kind: Exclude<Kind, 'raw'>): ParsedRoot {
  const trimmed = value.trim();
  if (!trimmed) return { items: [], rest: {} };

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const key = jsonKeyForKind(kind);
    const raw = parsed[key];
    const items = Array.isArray(raw)
      ? raw.filter(
          (item): item is Record<string, string> => typeof item === 'object' && item !== null,
        )
      : [];
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- deliberately destructured out of `rest`.
    const { [key]: _omitted, ...rest } = parsed;
    return { items, rest };
  } catch {
    return { items: [], rest: {} };
  }
}

function serializeItems(
  items: Record<string, string>[],
  kind: Exclude<Kind, 'raw'>,
  rest: Record<string, unknown>,
): string {
  if (items.length === 0 && Object.keys(rest).length === 0) return '';
  return JSON.stringify({ ...rest, [jsonKeyForKind(kind)]: items }, null, 2);
}

export function StructuredContentEditor({
  sectionType,
  sectionKey,
  slug,
  value,
  onChange,
  error,
}: {
  sectionType: string;
  sectionKey?: string;
  slug?: ProjectSlug;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const isWashProject = slug === 'wash';
  const isWaterProject = slug === 'water';

  if (
    sectionKey &&
    ((isWashProject && isTextOnlySection(sectionKey)) ||
      (isWaterProject && isWaterTextOnlySection(sectionKey)))
  ) {
    return (
      <p className="text-saat-muted text-[10px] leading-snug italic">
        This section doesn&apos;t use Additional Content — the fields above are all it needs.
      </p>
    );
  }

  const standardCardConfig =
    sectionKey && isWashProject ? getStandardCardSectionConfig(sectionKey) : undefined;
  const waterStandardCardConfig =
    sectionKey && isWaterProject ? getWaterStandardCardSectionConfig(sectionKey) : undefined;
  const resolvedStandardCardConfig = standardCardConfig ?? waterStandardCardConfig;
  if (resolvedStandardCardConfig) {
    return (
      <StandardCardsEditor
        itemLabel={resolvedStandardCardConfig.itemLabel}
        jsonKey={resolvedStandardCardConfig.jsonKey}
        minItems={resolvedStandardCardConfig.minItems}
        showLetterField={resolvedStandardCardConfig.showLetterField ?? false}
        value={value}
        onChange={onChange}
        error={error}
      />
    );
  }

  if (sectionKey && isWashProject && isGuidedFaqSection(sectionKey)) {
    return <FaqEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWashProject && isGuidedCtaSection(sectionKey)) {
    return <CtaSecondaryButtonEditor slug={slug} value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWashProject && isGuidedHeroSection(sectionKey)) {
    return <HeroEditor slug={slug} value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWashProject && isGuidedContactInfoSection(sectionKey)) {
    return <ContactInfoEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWashProject && isGuidedContactOfficeSection(sectionKey)) {
    return <ContactOfficeEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedAboutPreviewSection(sectionKey)) {
    return <AboutPreviewEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedWhoWeAreSection(sectionKey)) {
    return <WhoWeAreEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedWaterMissionVisionSection(sectionKey)) {
    return <MissionVisionEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedWaterGallerySection(sectionKey)) {
    return <GalleryEditor slug={slug} value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedFeaturedProductsSection(sectionKey)) {
    return <FeaturedProductsEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedHowItWorksSection(sectionKey)) {
    return <HowItWorksEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedWaterHeroSection(sectionKey)) {
    return <WaterHeroEditor slug={slug} value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedImpactStatsSection(sectionKey)) {
    return <ImpactStatsEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedTestimonialsSection(sectionKey)) {
    return <TestimonialsEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedPartnersSection(sectionKey)) {
    return <PartnersEditor slug={slug} value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedVendingLocatorSection(sectionKey)) {
    return <VendingLocatorEditor value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedHomeCtaSection(sectionKey)) {
    return <HomeCtaEditor slug={slug} value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedWaterContactInfoSection(sectionKey)) {
    return <ContactInfoEditor showLinkFields value={value} onChange={onChange} error={error} />;
  }

  if (sectionKey && isWaterProject && isGuidedWaterContactOfficeSection(sectionKey)) {
    return (
      <ContactOfficeEditor
        showAddressAndDirectionsFields
        value={value}
        onChange={onChange}
        error={error}
      />
    );
  }

  const kind = detectKind(sectionType);
  const useGuidedEditor = kind !== 'raw' && isGuidedShape(value, kind);

  if (!useGuidedEditor) {
    return (
      <div>
        <Textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Optional structured content for this section type, as JSON."
          className="text-saat-ink min-h-24 rounded-lg border-[#CAD2DE] bg-white font-mono text-[11px] leading-relaxed"
        />
        {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
        <span className="mt-1 block text-[10px] leading-snug text-[#8A96A8]">
          {kind === 'raw'
            ? "This section type doesn't have a guided editor yet — enter JSON directly, or leave it empty."
            : "The saved content isn't in the guided editor's format — edit the raw JSON here, or clear it to start over with the guided editor."}
        </span>
      </div>
    );
  }

  const guidedKind: Exclude<Kind, 'raw'> = kind;
  const { items, rest } = parseRoot(value, guidedKind);
  const fields = guidedKind === 'faq' ? FAQ_FIELDS : CARD_FIELDS;
  const itemNoun = guidedKind === 'faq' ? 'Question' : 'Card';

  function updateItem(index: number, key: string, next: string) {
    onChange(
      serializeItems(
        items.map((item, i) => (i === index ? { ...item, [key]: next } : item)),
        guidedKind,
        rest,
      ),
    );
  }

  function addItem() {
    const blank = Object.fromEntries(fields.map((field) => [field.key, '']));
    onChange(serializeItems([...items, blank], guidedKind, rest));
  }

  function removeItem(index: number) {
    onChange(
      serializeItems(
        items.filter((_, i) => i !== index),
        guidedKind,
        rest,
      ),
    );
  }

  return (
    <div className="space-y-2.5">
      {items.length === 0 && (
        <p className="text-saat-muted text-[10px] leading-snug">
          No {itemNoun.toLowerCase()}s yet. Add at least one to show structured content for this
          section on the public site.
        </p>
      )}

      {items.map((item, index) => (
        <div
          key={index}
          className="border-saat-border grid grid-cols-1 gap-2.5 rounded-lg border bg-[#FAFBFC] p-3 sm:grid-cols-2"
        >
          {fields.map((field) => {
            const fieldId = `structured-content-${guidedKind}-${index}-${field.key}`;
            return (
              <div key={field.key} className={field.multiline ? 'sm:col-span-2' : ''}>
                <Label
                  htmlFor={fieldId}
                  className="mb-1 block text-[10px] font-bold text-[#44546F]"
                >
                  {field.label}
                </Label>
                {field.multiline ? (
                  <Textarea
                    id={fieldId}
                    value={item[field.key] ?? ''}
                    onChange={(event) => updateItem(index, field.key, event.target.value)}
                    placeholder={field.placeholder}
                    className="text-saat-ink min-h-16 rounded-lg border-[#CAD2DE] bg-white text-[11px] leading-relaxed"
                  />
                ) : (
                  <Input
                    id={fieldId}
                    value={item[field.key] ?? ''}
                    onChange={(event) => updateItem(index, field.key, event.target.value)}
                    placeholder={field.placeholder}
                    className="text-saat-ink h-9 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
                  />
                )}
              </div>
            );
          })}
          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="text-[10px] font-bold text-[#C9372C] underline underline-offset-2"
            >
              Remove {itemNoun}
            </button>
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={addItem}
        className="h-8 border-[#CBD3DE] bg-white text-[10px] font-bold text-[#344054]"
      >
        + Add {itemNoun}
      </Button>

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
