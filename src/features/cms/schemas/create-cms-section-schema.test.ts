import { describe, expect, it } from 'vitest';

import { createCmsSectionSchema } from './create-cms-section-schema';

const waterSchema = createCmsSectionSchema(false, true);

const EMPTY_TRANSLATION = {
  title: '',
  subtitle: '',
  description: '',
  buttonText: '',
  buttonUrl: '',
  contentJson: '',
};

function values(overrides: {
  page: string;
  sectionType: string;
  sectionKey: string;
  contentJson?: string;
  buttonText?: string;
  buttonUrl?: string;
}) {
  return {
    page: overrides.page,
    sectionType: overrides.sectionType,
    sectionKey: overrides.sectionKey,
    displayOrder: 0,
    translations: {
      EN: {
        ...EMPTY_TRANSLATION,
        title: 'A Title',
        buttonText: overrides.buttonText ?? '',
        buttonUrl: overrides.buttonUrl ?? '',
        contentJson: overrides.contentJson ?? '',
      },
      KM: { ...EMPTY_TRANSLATION },
    },
  };
}

function contentJsonError(result: ReturnType<typeof waterSchema.safeParse>): string | undefined {
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path.join('.') === 'translations.EN.contentJson')
    ?.message;
}

function buttonUrlError(result: ReturnType<typeof waterSchema.safeParse>): string | undefined {
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path.join('.') === 'translations.EN.buttonUrl')
    ?.message;
}

describe('createCmsSectionSchema — WATER guided schema (fixes: incomplete guided content could be saved)', () => {
  it('an entirely untouched KM translation is never validated (matches existing WASH behavior)', () => {
    const result = waterSchema.safeParse(
      values({ page: 'Contact', sectionType: 'CONTACT', sectionKey: 'CONTACT_INFO' }),
    );
    // EN has a title but empty contentJson/items — this alone should not
    // pollute KM's independent, still-empty translation.
    expect(result.success).toBe(true);
  });

  describe('CONTACT_INFO — items need icon/title/value/description', () => {
    it('rejects an item missing value and description', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'CONTACT',
          sectionKey: 'CONTACT_INFO',
          contentJson: JSON.stringify({
            items: [{ icon: 'Phone', title: 'Call Us', value: '', description: '' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe(
        'Each contact item needs a title, value, and description.',
      );
    });

    it('accepts a fully-filled contact item', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'CONTACT',
          sectionKey: 'CONTACT_INFO',
          contentJson: JSON.stringify({
            items: [
              {
                icon: 'Phone',
                title: 'Call Us',
                value: '+855 12 345 678',
                description: 'Mon-Sat, 8am-6pm',
              },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('CONTACT_LOCATION — office details need a title and non-blank lines', () => {
    it('rejects a detail with no lines', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'CONTACT',
          sectionKey: 'CONTACT_LOCATION',
          contentJson: JSON.stringify({
            details: [{ icon: 'MapPin', title: 'Main Office', lines: [] }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe(
        'Each office detail needs a title and at least one non-blank line.',
      );
    });

    it('accepts a fully-filled office detail', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'CONTACT',
          sectionKey: 'CONTACT_LOCATION',
          contentJson: JSON.stringify({
            details: [{ icon: 'MapPin', title: 'Main Office', lines: ['Phnom Penh'] }],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('StandardCardsEditor-based sections (Core Value, Solution, Benefits, …) — cards need title + description', () => {
    it('rejects a card missing description', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CARDS',
          sectionKey: 'ABOUT_CORE_VALUE',
          contentJson: JSON.stringify({
            items: [{ title: 'Proven Track Record', description: '' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each item needs a title and description.');
    });

    it('accepts a fully-filled card', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CARDS',
          sectionKey: 'ABOUT_CORE_VALUE',
          contentJson: JSON.stringify({
            items: [{ title: 'Proven Track Record', description: '50,000+ families.' }],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('TESTIMONIALS — each entry needs message, name, and role', () => {
    it('rejects an incomplete testimonial', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'CUSTOM',
          sectionKey: 'TESTIMONIALS',
          contentJson: JSON.stringify({
            testimonials: [{ message: 'Great service', name: '', role: '' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each testimonial needs a message, name, and role.');
    });

    it('accepts a fully-filled testimonial', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'CUSTOM',
          sectionKey: 'TESTIMONIALS',
          contentJson: JSON.stringify({
            testimonials: [
              { message: 'Best water solution.', name: 'Sokha Chan', role: 'Shop Owner' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('IMPACT_STATS — each stat needs value, label, and description', () => {
    it('rejects an incomplete stat', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'STATS',
          sectionKey: 'IMPACT_STATS',
          contentJson: JSON.stringify({ stats: [{ value: '100%', label: '', description: '' }] }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each stat needs a value, label, and description.');
    });

    it('accepts a fully-filled stat', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'STATS',
          sectionKey: 'IMPACT_STATS',
          contentJson: JSON.stringify({
            stats: [{ value: '100%', label: 'Positive Impact', description: 'Every kiosk' }],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('WaterHeroEditor (HERO) — images, fixed 3 stats, and secondary button', () => {
    it('rejects a blank image entry mixed with a real one', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'HERO',
          sectionKey: 'HERO',
          contentJson: JSON.stringify({
            images: ['', '/hero.png'],
            stats: [
              { title: 'Smart', description: 'Technology' },
              { title: 'Clean', description: 'Water' },
              { title: 'Sustainable', description: 'Future' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Remove blank hero images, or fill them in.');
    });

    it('rejects an incomplete (not-all-3-filled) stat strip', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'HERO',
          sectionKey: 'HERO',
          contentJson: JSON.stringify({
            images: ['/hero.png'],
            stats: [{ title: 'Smart', description: 'Technology' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each stat needs a title and description.');
    });

    it('rejects a half-filled secondary button', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'HERO',
          sectionKey: 'HERO',
          contentJson: JSON.stringify({
            images: ['/hero.png'],
            stats: [
              { title: 'Smart', description: 'Technology' },
              { title: 'Clean', description: 'Water' },
              { title: 'Sustainable', description: 'Future' },
            ],
            secondaryButtonText: 'Learn More',
            secondaryButtonUrl: '',
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe(
        'Secondary button needs both text and a URL, or leave both blank.',
      );
    });

    it('accepts a fully-complete hero (images, all 3 stats, complete secondary button)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'HERO',
          sectionKey: 'HERO',
          contentJson: JSON.stringify({
            images: ['/hero.png'],
            stats: [
              { title: 'Smart', description: 'Technology' },
              { title: 'Clean', description: 'Water' },
              { title: 'Sustainable', description: 'Future' },
            ],
            secondaryButtonText: 'Learn More',
            secondaryButtonUrl: '/about',
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts a fully-complete hero with no secondary button at all (optional)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'HERO',
          sectionKey: 'HERO',
          contentJson: JSON.stringify({
            images: ['/hero.png'],
            stats: [
              { title: 'Smart', description: 'Technology' },
              { title: 'Clean', description: 'Water' },
              { title: 'Sustainable', description: 'Future' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('HOW_IT_WORKS — each of the fixed 3 steps needs a title and description', () => {
    it('rejects an incomplete step', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'FEATURES',
          sectionKey: 'HOW_IT_WORKS',
          contentJson: JSON.stringify({
            steps: [{ title: 'Choose Your Solution', description: '' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each step needs a title and description.');
    });

    it('accepts all 3 steps fully filled', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'FEATURES',
          sectionKey: 'HOW_IT_WORKS',
          contentJson: JSON.stringify({
            steps: [
              { title: 'Choose Your Solution', description: 'Pick a plan.' },
              { title: 'Book Installation', description: 'Within 48 hours.' },
              { title: 'Enjoy Clean Water', description: 'Immediately.' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('ABOUT_GALLERY — reject blank image entries', () => {
    it('rejects a blank image mixed with a real one', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'ABOUT_GALLERY',
          contentJson: JSON.stringify({ images: ['/gallery-1.png', ''] }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Remove blank gallery images, or fill them in.');
    });

    it('accepts a fully-filled image list', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'ABOUT_GALLERY',
          contentJson: JSON.stringify({ images: ['/gallery-1.png', '/gallery-2.png'] }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts an entirely empty image list', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'ABOUT_GALLERY',
          contentJson: JSON.stringify({ images: [] }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('FEATURED_PRODUCTS — reject blank product-ID entries', () => {
    it('rejects a blank product ID mixed with a real one', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'CARDS',
          sectionKey: 'FEATURED_PRODUCTS',
          contentJson: JSON.stringify({ productIds: ['product-001', ''] }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Remove blank product IDs, or fill them in.');
    });

    it('accepts fully-filled product IDs', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'CARDS',
          sectionKey: 'FEATURED_PRODUCTS',
          contentJson: JSON.stringify({ productIds: ['product-001', 'product-002'] }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('Any button/CTA field pair — one half filled requires the other', () => {
    it('rejects the primary Button Text/URL pair when only text is filled', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'HERO',
          sectionKey: 'CONTACT_HERO',
          buttonText: 'Chat With Us',
          buttonUrl: '',
        }),
      );
      expect(result.success).toBe(false);
      expect(buttonUrlError(result)).toBe('Button needs both text and a URL, or leave both blank.');
    });

    it('rejects the primary Button Text/URL pair when only the URL is filled', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'HERO',
          sectionKey: 'CONTACT_HERO',
          buttonText: '',
          buttonUrl: '/contact',
        }),
      );
      expect(result.success).toBe(false);
      expect(buttonUrlError(result)).toBe('Button needs both text and a URL, or leave both blank.');
    });

    it('accepts the primary Button Text/URL pair when both are filled', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'HERO',
          sectionKey: 'CONTACT_HERO',
          buttonText: 'Chat With Us',
          buttonUrl: '/contact',
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts leaving the primary button entirely blank', () => {
      const result = waterSchema.safeParse(
        values({ page: 'Contact', sectionType: 'HERO', sectionKey: 'CONTACT_HERO' }),
      );
      expect(result.success).toBe(true);
    });

    it("rejects HOME_CTA/ABOUT_CTA/CONTACT_CTA's secondary button when only one half is filled", () => {
      for (const sectionKey of ['HOME_CTA', 'ABOUT_CTA', 'CONTACT_CTA']) {
        const result = waterSchema.safeParse(
          values({
            page: 'Home',
            sectionType: 'CTA',
            sectionKey,
            contentJson: JSON.stringify({
              secondaryButtonText: 'Contact Us',
              secondaryButtonUrl: '',
            }),
          }),
        );
        expect(result.success, `expected ${sectionKey} to be rejected`).toBe(false);
        expect(contentJsonError(result)).toBe(
          'Secondary button needs both text and a URL, or leave both blank.',
        );
      }
    });

    it("accepts HOME_CTA/ABOUT_CTA/CONTACT_CTA's secondary button when fully filled", () => {
      for (const sectionKey of ['HOME_CTA', 'ABOUT_CTA', 'CONTACT_CTA']) {
        const result = waterSchema.safeParse(
          values({
            page: 'Home',
            sectionType: 'CTA',
            sectionKey,
            contentJson: JSON.stringify({
              secondaryButtonText: 'Contact Us',
              secondaryButtonUrl: '/contact',
            }),
          }),
        );
        expect(result.success, `expected ${sectionKey} to be accepted`).toBe(true);
      }
    });
  });

  describe('ABOUT_MISSION_VISION — both Mission and Vision are required', () => {
    it('rejects when Vision is blank', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'ABOUT_MISSION_VISION',
          contentJson: JSON.stringify({ mission: 'Eliminate water insecurity.', vision: '' }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Both Mission and Vision are required.');
    });

    it('rejects when Mission is blank', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'ABOUT_MISSION_VISION',
          contentJson: JSON.stringify({ mission: '', vision: 'Clean water for all.' }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Both Mission and Vision are required.');
    });

    it('accepts when both are filled', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'ABOUT_MISSION_VISION',
          contentJson: JSON.stringify({
            mission: 'Eliminate water insecurity.',
            vision: 'Clean water for all.',
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('PartnersEditor (PARTNERS_LOGOS, ABOUT_PARTNER) — every partner needs a name, in both groups', () => {
    it('rejects a Supported By partner missing a name', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'CUSTOM',
          sectionKey: 'PARTNERS_LOGOS',
          contentJson: JSON.stringify({
            supportedBy: [{ name: '', description: 'Ministry', logoUrl: '' }],
            strategicPartners: [],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each partner needs a name.');
    });

    it('rejects a Strategic Partners entry missing a name, on ABOUT_PARTNER too', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'ABOUT_PARTNER',
          contentJson: JSON.stringify({
            supportedBy: [],
            strategicPartners: [{ name: '', description: '', logoUrl: '' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each partner needs a name.');
    });

    it('accepts fully-named partners in both groups', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'CUSTOM',
          sectionKey: 'PARTNERS_LOGOS',
          contentJson: JSON.stringify({
            supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
            strategicPartners: [{ name: 'MFP', description: '', logoUrl: '' }],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('AboutPreviewEditor (HOME_ABOUT_PREVIEW, ABOUT_PURPOSE) — reject blank checklist items', () => {
    it('rejects a blank checklist item mixed with a real one', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'ABOUT_PURPOSE',
          contentJson: JSON.stringify({ checklistItems: ['Locally owned', ''] }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Remove blank checklist items, or fill them in.');
    });

    it('accepts fully-filled checklist items', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'ABOUT_PURPOSE',
          contentJson: JSON.stringify({ checklistItems: ['Locally owned', 'ISO-certified'] }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  it('a completely untouched translation (no title, nothing at all) is never validated, matching WASH', () => {
    const blank = {
      page: 'Home',
      sectionType: 'CUSTOM',
      sectionKey: 'TESTIMONIALS',
      displayOrder: 0,
      translations: { EN: { ...EMPTY_TRANSLATION }, KM: { ...EMPTY_TRANSLATION } },
    };
    expect(waterSchema.safeParse(blank).success).toBe(true);
  });
});
