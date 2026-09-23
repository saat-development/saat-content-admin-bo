import { z } from 'zod';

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
import { isGuidedContactInfoSection } from '../wash/guided-wash-contact-info-sections';
import { isGuidedContactOfficeSection } from '../wash/guided-wash-contact-office-sections';
import { isGuidedCtaSection } from '../wash/guided-wash-cta-sections';
import { isGuidedFaqSection } from '../wash/guided-wash-faq-sections';
import { isGuidedHeroSection } from '../wash/guided-wash-hero-sections';
import { getStandardCardSectionConfig } from '../wash/wash-standard-card-sections';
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

export const cmsTranslationSchema = z.object({
  title: z.string().max(255, 'Title must be 255 characters or fewer'),
  subtitle: z.string().max(500, 'Subtitle must be 500 characters or fewer'),
  description: z.string(),
  buttonText: z.string().max(100, 'Button text must be 100 characters or fewer'),
  buttonUrl: z.string().max(500, 'Button URL must be 500 characters or fewer'),
  contentJson: z.string(),
});

function isTranslationEmpty(t: z.infer<typeof cmsTranslationSchema>): boolean {
  return (
    !t.title.trim() &&
    !t.subtitle.trim() &&
    !t.description.trim() &&
    !t.buttonText.trim() &&
    !t.buttonUrl.trim() &&
    !t.contentJson.trim()
  );
}

const baseCreateCmsSectionSchema = z.object({
  page: z.string().trim().min(1, 'Page is required'),
  sectionType: z.string().trim().min(1, 'Section type is required'),
  sectionKey: z
    .string()
    .trim()
    .min(1, 'Section key is required')
    .max(100, 'Section key must be 100 characters or fewer'),
  displayOrder: z.number().int().min(0, 'Display order must be 0 or greater'),
  translations: z.object({
    EN: cmsTranslationSchema,
    KM: cmsTranslationSchema,
  }),
});

const washGuidedCreateCmsSectionSchema = baseCreateCmsSectionSchema.superRefine((values, ctx) => {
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

const waterGuidedCreateCmsSectionSchema = baseCreateCmsSectionSchema.superRefine((values, ctx) => {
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

export function createCmsSectionSchema(isWashProject: boolean, isWaterProject: boolean = false) {
  if (isWashProject) return washGuidedCreateCmsSectionSchema;
  if (isWaterProject) return waterGuidedCreateCmsSectionSchema;
  return baseCreateCmsSectionSchema;
}

export type CmsTranslationFormValues = z.infer<typeof cmsTranslationSchema>;
export type CreateCmsSectionFormValues = z.infer<typeof baseCreateCmsSectionSchema>;
