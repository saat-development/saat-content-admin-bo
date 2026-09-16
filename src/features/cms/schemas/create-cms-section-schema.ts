import { z } from 'zod';

import { countIncompleteContactInfoItems } from '../components/contact-info-editor';
import { countInvalidOfficeDetails } from '../components/contact-office-editor';
import { isSecondaryButtonIncomplete } from '../components/cta-secondary-button-editor';
import { countIncompleteFaqItems } from '../components/faq-editor';
import {
  hasBlankHeroImages,
  hasBlankHeroTrustItems,
  isHeroSecondaryButtonIncomplete,
} from '../components/hero-editor';
import {
  countIncompleteStandardCardItems,
  countStandardCardItems,
} from '../components/standard-cards-editor';
import { isGuidedContactInfoSection } from '../guided-contact-info-sections';
import { isGuidedContactOfficeSection } from '../guided-contact-office-sections';
import { isGuidedCtaSection } from '../guided-cta-sections';
import { isGuidedFaqSection } from '../guided-faq-sections';
import { isGuidedHeroSection } from '../guided-hero-sections';
import { getStandardCardSectionConfig } from '../standard-card-sections';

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

export function createCmsSectionSchema(isWashProject: boolean) {
  return isWashProject ? washGuidedCreateCmsSectionSchema : baseCreateCmsSectionSchema;
}

export type CmsTranslationFormValues = z.infer<typeof cmsTranslationSchema>;
export type CreateCmsSectionFormValues = z.infer<typeof baseCreateCmsSectionSchema>;
