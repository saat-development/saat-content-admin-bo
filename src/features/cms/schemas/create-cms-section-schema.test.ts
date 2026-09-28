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
      values({ page: 'Contact', sectionType: 'CONTACT', sectionKey: 'contact-info' }),
    );
    // EN has a title but empty contentJson/items — this alone should not
    // pollute KM's independent, still-empty translation.
    expect(result.success).toBe(true);
  });

  describe('CONTACT_INFO — items need icon/title/value/description/link/action', () => {
    it('rejects an item missing value and description', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'CONTACT',
          sectionKey: 'contact-info',
          contentJson: JSON.stringify({
            items: [{ icon: 'Phone', title: 'Call Us', value: '', description: '' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe(
        'Each contact item needs a title, value, description, link, and action label.',
      );
    });

    it('rejects an otherwise-complete item missing href/action', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'CONTACT',
          sectionKey: 'contact-info',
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
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe(
        'Each contact item needs a title, value, description, link, and action label.',
      );
    });

    it('accepts a fully-filled contact item', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'CONTACT',
          sectionKey: 'contact-info',
          contentJson: JSON.stringify({
            items: [
              {
                icon: 'Phone',
                title: 'Call Us',
                value: '+855 12 345 678',
                description: 'Mon-Sat, 8am-6pm',
                href: 'tel:+85512345678',
                action: 'Call Now',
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
          sectionKey: 'contact-location',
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

    it('rejects an otherwise-complete detail missing the address/directions fields', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'CONTACT',
          sectionKey: 'contact-location',
          contentJson: JSON.stringify({
            details: [{ icon: 'MapPin', title: 'Main Office', lines: ['Phnom Penh'] }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe(
        'Address Line 1, Address Line 2, and the Get Directions URL are all required.',
      );
    });

    it('accepts a fully-filled office detail plus address/directions fields', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'CONTACT',
          sectionKey: 'contact-location',
          contentJson: JSON.stringify({
            details: [{ icon: 'MapPin', title: 'Main Office', lines: ['Phnom Penh'] }],
            addressLine1: 'SAAT R&D Center',
            addressLine2: 'Phnom Penh, Cambodia',
            directionsUrl: 'https://maps.app.goo.gl/xyz',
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
          sectionKey: 'about-core-value',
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
          sectionKey: 'about-core-value',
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
          sectionKey: 'home-testimonials',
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
          sectionKey: 'home-testimonials',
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
          sectionKey: 'home-impact',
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
          sectionKey: 'home-impact',
          contentJson: JSON.stringify({
            stats: [{ value: '100%', label: 'Positive Impact', description: 'Every kiosk' }],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('WaterHeroEditor (HERO) — images, freely-lengthed stats, and secondary button', () => {
    it('rejects a blank image entry mixed with a real one', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'HERO',
          sectionKey: 'home-hero',
          contentJson: JSON.stringify({
            images: ['', '/hero.png'],
            stats: [{ title: 'Smart', description: 'Technology' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Remove blank hero images, or fill them in.');
    });

    it('rejects an incomplete stat (only one of title/description filled)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'HERO',
          sectionKey: 'home-hero',
          contentJson: JSON.stringify({
            images: ['/hero.png'],
            stats: [{ title: 'Smart', description: '' }],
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
          sectionKey: 'home-hero',
          contentJson: JSON.stringify({
            images: ['/hero.png'],
            stats: [{ title: 'Smart', description: 'Technology' }],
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

    it('accepts a fully-complete hero (image, complete stats, complete secondary button)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'HERO',
          sectionKey: 'home-hero',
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
          sectionKey: 'home-hero',
          contentJson: JSON.stringify({
            images: ['/hero.png'],
            stats: [{ title: 'Smart', description: 'Technology' }],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  // Stats have no minimum or maximum count for any WATER Hero section
  // (home-hero, about-hero, contact-hero, solutions-hero all share this
  // rule) — only completeness of whichever rows exist is enforced.
  describe('WaterHeroEditor stats — no fixed count, 0/1/2/4+ items all valid as long as each is complete', () => {
    it('accepts zero stats', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'HERO',
          sectionKey: 'contact-hero',
          contentJson: JSON.stringify({ images: ['/contact-hero.png'], stats: [] }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts exactly one complete stat', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'HERO',
          sectionKey: 'contact-hero',
          contentJson: JSON.stringify({
            images: ['/contact-hero.png'],
            stats: [{ title: 'Support', description: '24/7' }],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts exactly two complete stats', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Solutions',
          sectionType: 'HERO',
          sectionKey: 'solutions-hero',
          contentJson: JSON.stringify({
            images: ['/solutions-hero.png'],
            stats: [
              { title: 'Filters', description: 'Installed' },
              { title: 'Coverage', description: 'Nationwide' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it("accepts four complete stats (more than home-hero's old fixed 3)", () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Solutions',
          sectionType: 'HERO',
          sectionKey: 'solutions-hero',
          contentJson: JSON.stringify({
            images: ['/solutions-hero.png'],
            stats: [
              { title: 'Filters', description: 'Installed' },
              { title: 'Coverage', description: 'Nationwide' },
              { title: 'Response', description: 'Fast' },
              { title: 'Support', description: '24/7' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('rejects a partially-filled stat regardless of sectionKey (contact-hero)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'HERO',
          sectionKey: 'contact-hero',
          contentJson: JSON.stringify({
            images: ['/contact-hero.png'],
            stats: [{ title: 'Support', description: '' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each stat needs a title and description.');
    });

    it('rejects a partially-filled stat regardless of sectionKey (solutions-hero)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Solutions',
          sectionType: 'HERO',
          sectionKey: 'solutions-hero',
          contentJson: JSON.stringify({
            images: ['/solutions-hero.png'],
            stats: [{ title: '', description: 'Installed' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each stat needs a title and description.');
    });
  });

  describe('HOW_IT_WORKS — no fixed step count, 0/1/2/4+ items all valid as long as each is complete', () => {
    it('rejects an incomplete step', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'FEATURES',
          sectionKey: 'home-how-it-works',
          contentJson: JSON.stringify({
            items: [{ title: 'Choose Your Solution', description: '' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each step needs a title and description.');
    });

    it('accepts 3 fully-filled steps', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'FEATURES',
          sectionKey: 'home-how-it-works',
          contentJson: JSON.stringify({
            items: [
              { title: 'Choose Your Solution', description: 'Pick a plan.' },
              { title: 'Book Installation', description: 'Within 48 hours.' },
              { title: 'Enjoy Clean Water', description: 'Immediately.' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts zero steps', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'FEATURES',
          sectionKey: 'home-how-it-works',
          contentJson: JSON.stringify({ items: [] }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts a single fully-filled step', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'FEATURES',
          sectionKey: 'home-how-it-works',
          contentJson: JSON.stringify({
            items: [{ title: 'Choose Your Solution', description: 'Pick a plan.' }],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts two fully-filled steps', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'FEATURES',
          sectionKey: 'home-how-it-works',
          contentJson: JSON.stringify({
            items: [
              { title: 'Choose Your Solution', description: 'Pick a plan.' },
              { title: 'Book Installation', description: 'Within 48 hours.' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts four fully-filled steps (more than the old fixed 3)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'FEATURES',
          sectionKey: 'home-how-it-works',
          contentJson: JSON.stringify({
            items: [
              { title: 'Choose Your Solution', description: 'Pick a plan.' },
              { title: 'Book Installation', description: 'Within 48 hours.' },
              { title: 'Enjoy Clean Water', description: 'Immediately.' },
              { title: 'Refer a Friend', description: 'Get a discount.' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('ABOUT_GALLERY — reject partially-filled images (unbounded repeatable list)', () => {
    it('rejects an image with an image URL but no alt/title/description', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-gallery',
          contentJson: JSON.stringify({
            images: [{ image: '/gallery-1.png', alt: '', title: '', description: '' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Remove blank gallery images, or fill them in.');
    });

    it('accepts a fully-filled image', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-gallery',
          contentJson: JSON.stringify({
            images: [
              { image: '/gallery-1.png', alt: 'Main', title: 'Our Story', description: 'D' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts more than 4 fully-filled images (unbounded list)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-gallery',
          contentJson: JSON.stringify({
            images: Array.from({ length: 5 }, (_, i) => ({
              image: `/gallery-${i}.png`,
              alt: `Alt ${i}`,
              title: `Title ${i}`,
              description: `Desc ${i}`,
            })),
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('rejects an entirely blank image entry (added but never filled in)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-gallery',
          contentJson: JSON.stringify({
            images: [{ image: '', alt: '', title: '', description: '' }],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Remove blank gallery images, or fill them in.');
    });

    it('accepts an empty images array (not yet filled in)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-gallery',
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
          sectionKey: 'home-featured-products',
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
          sectionKey: 'home-featured-products',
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
          sectionKey: 'contact-hero',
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
          sectionKey: 'contact-hero',
          buttonText: '',
          buttonUrl: '/contact',
        }),
      );
      expect(result.success).toBe(false);
      expect(buttonUrlError(result)).toBe('Button needs both text and a URL, or leave both blank.');
    });

    // contact-hero is a guided WaterHeroEditor section, but unlike
    // home-hero its stats are fully optional (see the
    // "contact-hero/solutions-hero — stats are optional" describe block
    // below), so a minimal image-only payload is enough to isolate the
    // primary-button assertion here.
    const minimalContactHeroContentJson = JSON.stringify({ images: ['/contact-hero.png'] });

    it('accepts the primary Button Text/URL pair when both are filled', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'HERO',
          sectionKey: 'contact-hero',
          contentJson: minimalContactHeroContentJson,
          buttonText: 'Chat With Us',
          buttonUrl: '/contact',
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts leaving the primary button entirely blank', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Contact',
          sectionType: 'HERO',
          sectionKey: 'contact-hero',
          contentJson: minimalContactHeroContentJson,
        }),
      );
      expect(result.success).toBe(true);
    });

    it("rejects HOME_CTA/ABOUT_CTA/CONTACT_CTA's secondary button when only one half is filled", () => {
      for (const sectionKey of ['home-cta', 'about-cta', 'contact-cta']) {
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
      for (const sectionKey of ['home-cta', 'about-cta', 'contact-cta']) {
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

  describe('ABOUT_MISSION_VISION — all six fields (body, title, label per side) are required', () => {
    it('rejects when Vision body is blank', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-mission-vision',
          contentJson: JSON.stringify({
            mission: 'Eliminate water insecurity.',
            missionTitle: 'MT',
            missionLabel: 'ML',
            vision: '',
            visionTitle: 'VT',
            visionLabel: 'VL',
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Both Mission and Vision are required.');
    });

    it('rejects when Mission body is blank', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-mission-vision',
          contentJson: JSON.stringify({
            mission: '',
            missionTitle: 'MT',
            missionLabel: 'ML',
            vision: 'Clean water for all.',
            visionTitle: 'VT',
            visionLabel: 'VL',
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Both Mission and Vision are required.');
    });

    it('rejects when body text is filled but title/label are missing', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-mission-vision',
          contentJson: JSON.stringify({
            mission: 'Eliminate water insecurity.',
            vision: 'Clean water for all.',
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Both Mission and Vision are required.');
    });

    it('accepts when all six fields are filled', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-mission-vision',
          contentJson: JSON.stringify({
            mission: 'Eliminate water insecurity.',
            missionTitle: 'Eliminating Water Insecurity',
            missionLabel: 'MISSION',
            vision: 'Clean water for all.',
            visionTitle: 'Clean Water For Every Household',
            visionLabel: 'VISION',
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
          sectionKey: 'home-partners',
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
          sectionKey: 'about-partner',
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
          sectionKey: 'home-partners',
          contentJson: JSON.stringify({
            supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
            strategicPartners: [{ name: 'MFP', description: '', logoUrl: '' }],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('AboutPreviewEditor (HOME_ABOUT_PREVIEW only) — reject blank checklist items', () => {
    it('rejects a blank checklist item mixed with a real one', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'CUSTOM',
          sectionKey: 'home-about',
          contentJson: JSON.stringify({ highlights: ['Locally owned', ''] }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Remove blank checklist items, or fill them in.');
    });

    it('accepts fully-filled checklist items', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'Home',
          sectionType: 'CUSTOM',
          sectionKey: 'home-about',
          contentJson: JSON.stringify({ highlights: ['Locally owned', 'ISO-certified'] }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('ABOUT_PURPOSE — moved to StandardCardsEditor (3-card grid), not AboutPreviewEditor', () => {
    it('rejects a card missing description', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-purpose',
          contentJson: JSON.stringify({ items: [{ title: 'Simpler', description: '' }] }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe('Each item needs a title and description.');
    });

    it('accepts fully-filled cards', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'CUSTOM',
          sectionKey: 'about-purpose',
          contentJson: JSON.stringify({
            items: [{ title: 'Simpler', description: 'One tap, clean water.' }],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  describe('ABOUT_WHO_WE_ARE — needs at least 1 description paragraph and exactly 3 complete cards', () => {
    it('rejects when descriptions is empty but cards are set', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'ABOUT',
          sectionKey: 'about-who-we-are',
          contentJson: JSON.stringify({
            descriptions: [],
            cards: [
              { icon: 'Building2', title: 'Cambodia-Based', description: 'D1' },
              { icon: 'Lightbulb', title: 'Smart Innovation', description: 'D2' },
              { icon: 'Users', title: 'Creating Opportunities', description: 'D3' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe(
        'Add at least one description paragraph (no blanks) and exactly 3 complete cards.',
      );
    });

    it('rejects when a descriptions entry is blank', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'ABOUT',
          sectionKey: 'about-who-we-are',
          contentJson: JSON.stringify({ descriptions: ['Second paragraph.', ''] }),
        }),
      );
      expect(result.success).toBe(false);
      expect(contentJsonError(result)).toBe(
        'Add at least one description paragraph (no blanks) and exactly 3 complete cards.',
      );
    });

    it('accepts descriptions plus 3 complete cards', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'ABOUT',
          sectionKey: 'about-who-we-are',
          contentJson: JSON.stringify({
            descriptions: ['Second paragraph.', 'Third paragraph.'],
            cards: [
              { icon: 'Building2', title: 'Cambodia-Based', description: 'D1' },
              { icon: 'Lightbulb', title: 'Smart Innovation', description: 'D2' },
              { icon: 'Users', title: 'Creating Opportunities', description: 'D3' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts more than 2 descriptions plus 3 complete cards (unbounded list)', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'ABOUT',
          sectionKey: 'about-who-we-are',
          contentJson: JSON.stringify({
            descriptions: ['P2', 'P3', 'P4', 'P5'],
            cards: [
              { icon: 'Building2', title: 'Cambodia-Based', description: 'D1' },
              { icon: 'Lightbulb', title: 'Smart Innovation', description: 'D2' },
              { icon: 'Users', title: 'Creating Opportunities', description: 'D3' },
            ],
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('accepts a completely untouched (blank) section', () => {
      const result = waterSchema.safeParse(
        values({
          page: 'About',
          sectionType: 'ABOUT',
          sectionKey: 'about-who-we-are',
        }),
      );
      expect(result.success).toBe(true);
    });
  });

  it('a completely untouched translation (no title, nothing at all) is never validated, matching WASH', () => {
    const blank = {
      page: 'Home',
      sectionType: 'CUSTOM',
      sectionKey: 'home-testimonials',
      displayOrder: 0,
      translations: { EN: { ...EMPTY_TRANSLATION }, KM: { ...EMPTY_TRANSLATION } },
    };
    expect(waterSchema.safeParse(blank).success).toBe(true);
  });
});
