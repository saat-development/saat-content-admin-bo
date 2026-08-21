import { z } from 'zod';

export const cmsTranslationSchema = z.object({
  title: z.string().max(255, 'Title must be 255 characters or fewer'),
  subtitle: z.string().max(500, 'Subtitle must be 500 characters or fewer'),
  description: z.string(),
  buttonText: z.string().max(100, 'Button text must be 100 characters or fewer'),
  buttonUrl: z.string().max(500, 'Button URL must be 500 characters or fewer'),
  contentJson: z.string(),
});

export const createCmsSectionSchema = z.object({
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

export type CmsTranslationFormValues = z.infer<typeof cmsTranslationSchema>;
export type CreateCmsSectionFormValues = z.infer<typeof createCmsSectionSchema>;
