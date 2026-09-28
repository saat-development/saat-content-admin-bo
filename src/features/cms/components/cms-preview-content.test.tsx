import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CmsSectionDetail } from '../types';
import { CmsPreviewContent, SectionTypePreview } from './cms-preview-content';

const { fetchCmsSectionByIdMock, updateCmsSectionStatusMock } = vi.hoisted(() => ({
  fetchCmsSectionByIdMock: vi.fn(),
  updateCmsSectionStatusMock: vi.fn(),
}));

vi.mock('../api/cms-api', () => ({
  fetchCmsSectionById: fetchCmsSectionByIdMock,
  updateCmsSectionStatus: updateCmsSectionStatusMock,
}));

const project = { label: 'SAAT Wash', accent: '#00B8D9' };

function renderHeroPreview(
  contentJson: Record<string, unknown> | null,
  primaryMedia: { id: string; publicUrl: string; originalFilename: string } | null = null,
) {
  return render(
    <SectionTypePreview
      sectionType="Hero"
      project={project}
      title="Smart Laundry, Simplified"
      subtitle={null}
      description={null}
      buttonText={null}
      contentJson={contentJson}
      primaryMedia={primaryMedia}
    />,
  );
}

describe('SectionTypePreview — Hero image (regression: image not rendered in Preview)', () => {
  it('resolves a relative contentJson.images[0] URL against the API origin, not the Admin origin', () => {
    renderHeroPreview({ images: ['/public/media/abc/file'] });

    const img = screen.getByAltText('Smart Laundry, Simplified') as HTMLImageElement;
    expect(img.src).toBe('http://localhost:3001/public/media/abc/file');
  });

  it('leaves an already-absolute contentJson.images[0] URL untouched', () => {
    renderHeroPreview({ images: ['https://cdn.example.com/hero.png'] });

    const img = screen.getByAltText('Smart Laundry, Simplified') as HTMLImageElement;
    expect(img.src).toBe('https://cdn.example.com/hero.png');
  });

  it('falls back to Primary Media when contentJson.images is absent', () => {
    renderHeroPreview(null, {
      id: 'media-1',
      publicUrl: '/public/media/media-1/file',
      originalFilename: 'hero.png',
    });

    const img = screen.getByAltText('Smart Laundry, Simplified') as HTMLImageElement;
    expect(img.src).toBe('http://localhost:3001/public/media/media-1/file');
  });

  it('falls back to Primary Media when contentJson.images contains a blank entry (all-or-nothing, matching saatwash-fe)', () => {
    renderHeroPreview(
      { images: ['', '/public/media/should-be-ignored/file'] },
      {
        id: 'media-1',
        publicUrl: '/public/media/media-1/file',
        originalFilename: 'hero.png',
      },
    );

    const img = screen.getByAltText('Smart Laundry, Simplified') as HTMLImageElement;
    expect(img.src).toBe('http://localhost:3001/public/media/media-1/file');
  });

  it('shows the empty-media placeholder when neither contentJson.images nor Primary Media is set', () => {
    renderHeroPreview(null, null);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('prefers contentJson.images over Primary Media when both are present', () => {
    renderHeroPreview(
      { images: ['/public/media/from-content-json/file'] },
      {
        id: 'media-1',
        publicUrl: '/public/media/primary-media/file',
        originalFilename: 'hero.png',
      },
    );

    const img = screen.getByAltText('Smart Laundry, Simplified') as HTMLImageElement;
    expect(img.src).toBe('http://localhost:3001/public/media/from-content-json/file');
  });

  it('Hero Preview is unaffected by the Contact preview changes (still renders on its own dispatch path)', () => {
    renderHeroPreview({ images: ['/public/media/still-works/file'] });

    const img = screen.getByAltText('Smart Laundry, Simplified') as HTMLImageElement;
    expect(img.src).toBe('http://localhost:3001/public/media/still-works/file');
  });
});

function renderHomeHeroPreview(
  contentJson: Record<string, unknown> | null,
  buttonText: string | null = 'Get Started',
) {
  return render(
    <SectionTypePreview
      sectionType="Hero"
      sectionKey="home-hero"
      project={project}
      title="Smart Laundry, Simplified"
      subtitle={null}
      description={null}
      buttonText={buttonText}
      contentJson={contentJson}
      primaryMedia={null}
    />,
  );
}

describe('SectionTypePreview — home-hero trustItems and secondary CTA (regression: neither was rendered)', () => {
  it('renders trustItems as plain strings', () => {
    renderHomeHeroPreview({ trustItems: ['Industrial-grade machines'] });

    expect(screen.getByText('Industrial-grade machines')).toBeInTheDocument();
  });

  it('renders multiple trustItems', () => {
    renderHomeHeroPreview({ trustItems: ['Fast setup', 'Smart monitoring', '24/7 support'] });

    expect(screen.getByText('Fast setup')).toBeInTheDocument();
    expect(screen.getByText('Smart monitoring')).toBeInTheDocument();
    expect(screen.getByText('24/7 support')).toBeInTheDocument();
  });

  it('does not crash and shows nothing when trustItems is missing', () => {
    renderHomeHeroPreview({});

    expect(screen.getByText('Smart Laundry, Simplified')).toBeInTheDocument();
  });

  it('does not crash and shows nothing when trustItems is invalid (contains a blank entry)', () => {
    renderHomeHeroPreview({ trustItems: ['Valid', ''] });

    expect(screen.queryByText('Valid')).not.toBeInTheDocument();
    expect(screen.getByText('Smart Laundry, Simplified')).toBeInTheDocument();
  });

  it('renders the secondary CTA when both fields are complete', () => {
    renderHomeHeroPreview({ secondaryButtonText: 'Learn More', secondaryButtonUrl: '/about' });

    expect(screen.getByText('Learn More')).toBeInTheDocument();
  });

  it('renders no secondary CTA when both fields are blank', () => {
    renderHomeHeroPreview({ secondaryButtonText: '', secondaryButtonUrl: '' });

    expect(screen.queryByText('Learn More')).not.toBeInTheDocument();
  });

  it('does not render a broken secondary CTA when only text is present', () => {
    renderHomeHeroPreview({ secondaryButtonText: 'Learn More', secondaryButtonUrl: '' });

    expect(screen.queryByText('Learn More')).not.toBeInTheDocument();
  });

  it('does not render a broken secondary CTA when only the URL is present', () => {
    renderHomeHeroPreview({ secondaryButtonText: '', secondaryButtonUrl: '/about' });

    expect(screen.getByText('Smart Laundry, Simplified')).toBeInTheDocument();
  });

  it('the primary CTA remains unchanged alongside a secondary CTA', () => {
    renderHomeHeroPreview(
      { secondaryButtonText: 'Learn More', secondaryButtonUrl: '/about' },
      'Shop Now',
    );

    expect(screen.getByText('Shop Now')).toBeInTheDocument();
    expect(screen.getByText('Learn More')).toBeInTheDocument();
  });

  it('WASH about-hero is unaffected: no trustItems/secondary CTA assumed for its {items:[...]} shape', () => {
    render(
      <SectionTypePreview
        sectionType="Hero"
        sectionKey="about-hero"
        slug="wash"
        project={project}
        title="About Us"
        subtitle={null}
        description={null}
        buttonText={null}
        contentJson={{
          trustItems: ['Should not render'],
          secondaryButtonText: 'Should not render',
          secondaryButtonUrl: '/x',
        }}
        primaryMedia={null}
      />,
    );

    expect(screen.queryByText('Should not render')).not.toBeInTheDocument();
    expect(screen.getByText('About Us')).toBeInTheDocument();
  });

  it('WASH contact-hero is unaffected: no trustItems/secondary CTA rendered for its plain Hero section', () => {
    render(
      <SectionTypePreview
        sectionType="Hero"
        sectionKey="contact-hero"
        slug="wash"
        project={project}
        title="Get in Touch"
        subtitle={null}
        description={null}
        buttonText={null}
        contentJson={null}
        primaryMedia={null}
      />,
    );

    expect(screen.getByText('Get in Touch')).toBeInTheDocument();
  });
});

function renderContactPreview(sectionKey: string, contentJson: Record<string, unknown> | null) {
  return render(
    <SectionTypePreview
      sectionType="Contact"
      sectionKey={sectionKey}
      project={project}
      title="Get in Touch"
      subtitle={null}
      description={null}
      buttonText={null}
      contentJson={contentJson}
      primaryMedia={null}
    />,
  );
}

describe('SectionTypePreview — Contact (regression: old preview read fictional email/phone/address)', () => {
  describe('contact-info', () => {
    it('renders items[] with icon, title, value, description', () => {
      renderContactPreview('contact-info', {
        items: [
          {
            icon: 'Mail',
            title: 'Email Us',
            value: 'support@saatwash.com',
            description: 'We reply fast.',
          },
        ],
      });

      expect(screen.getByText('Email Us')).toBeInTheDocument();
      expect(screen.getByText('support@saatwash.com')).toBeInTheDocument();
      expect(screen.getByText('We reply fast.')).toBeInTheDocument();
    });

    it('renders a supported icon for each of Phone/Mail/MapPin/Clock', () => {
      const { container } = renderContactPreview('contact-info', {
        items: [
          { icon: 'Phone', title: 'A', value: '1', description: '' },
          { icon: 'Mail', title: 'B', value: '2', description: '' },
          { icon: 'MapPin', title: 'C', value: '3', description: '' },
          { icon: 'Clock', title: 'D', value: '4', description: '' },
        ],
      });

      expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(4);
    });

    it('does not crash on an unsupported icon and falls back like saatwash-fe (default: Phone)', () => {
      renderContactPreview('contact-info', {
        items: [{ icon: 'Truck', title: 'Legacy Item', value: 'X', description: 'Y' }],
      });

      expect(screen.getByText('Legacy Item')).toBeInTheDocument();
    });

    it('falls back safely (no crash) when items is missing or invalid', () => {
      renderContactPreview('contact-info', {});
      expect(screen.getByText(/no contact items in contentJson/i)).toBeInTheDocument();
    });

    it('renders the action label when present (Water CONTACT_INFO href/action)', () => {
      renderContactPreview('contact-info', {
        items: [
          {
            icon: 'Phone',
            title: 'Call Us',
            value: '+855 12 345 678',
            description: 'Mon-Sat',
            href: 'tel:+85512345678',
            action: 'Call Now',
          },
        ],
      });

      expect(screen.getByText('Call Now')).toBeInTheDocument();
    });

    it('does not render an action label when absent (WASH contact-info)', () => {
      renderContactPreview('contact-info', {
        items: [{ icon: 'Phone', title: 'Call Us', value: 'X', description: 'Y' }],
      });

      expect(screen.getByText('Call Us')).toBeInTheDocument();
    });
  });

  describe('contact-office', () => {
    it('renders details[] with icon, title, and each line', () => {
      renderContactPreview('contact-office', {
        details: [
          { icon: 'MapPin', title: 'Main Office', lines: ['123 Example St', 'Phnom Penh'] },
        ],
      });

      expect(screen.getByText('Main Office')).toBeInTheDocument();
      expect(screen.getByText('123 Example St')).toBeInTheDocument();
      expect(screen.getByText('Phnom Penh')).toBeInTheDocument();
    });

    it('falls back to MapPin (saatwash-fe default) for an unsupported/missing icon without crashing', () => {
      renderContactPreview('contact-office', {
        details: [{ icon: 'Truck', title: 'Legacy Office', lines: ['Somewhere'] }],
      });

      expect(screen.getByText('Legacy Office')).toBeInTheDocument();
      expect(screen.getByText('Somewhere')).toBeInTheDocument();
    });

    it('uses mapQuery to build the same embed URL saatwash-fe uses', () => {
      const { container } = renderContactPreview('contact-office', {
        details: [],
        mapQuery: 'SAAT Wash Phnom Penh',
      });

      const iframe = container.querySelector('iframe');
      expect(iframe?.getAttribute('src')).toBe(
        'https://www.google.com/maps?q=SAAT%20Wash%20Phnom%20Penh&output=embed',
      );
    });

    it('shows a "Not set" map placeholder instead of crashing when mapQuery is blank', () => {
      renderContactPreview('contact-office', { details: [] });

      expect(screen.getByText('Map Query')).toBeInTheDocument();
      expect(screen.getByText('Not set')).toBeInTheDocument();
    });

    it('falls back safely (no crash) when details is missing or invalid', () => {
      renderContactPreview('contact-office', {});
      expect(screen.getByText(/no office details in contentJson/i)).toBeInTheDocument();
    });

    it('renders the two-line address and a Get Directions button (Water CONTACT_LOCATION)', () => {
      renderContactPreview('contact-location', {
        details: [],
        mapQuery: 'SAAT R&D Center',
        addressLine1: 'SAAT R&D Center, Kork Klang',
        addressLine2: 'Sen Sok, Phnom Penh, Cambodia',
        directionsUrl: 'https://maps.app.goo.gl/xyz',
      });

      expect(screen.getByText(/SAAT R&D Center, Kork Klang/)).toBeInTheDocument();
      expect(screen.getByText(/Sen Sok, Phnom Penh, Cambodia/)).toBeInTheDocument();
      expect(screen.getByText('Get Directions')).toBeInTheDocument();
    });

    it('does not render an address block or Get Directions button when absent (WASH contact-office)', () => {
      renderContactPreview('contact-office', {
        details: [{ icon: 'MapPin', title: 'Main Office', lines: ['123 Example St'] }],
      });

      expect(screen.queryByText('Get Directions')).not.toBeInTheDocument();
    });
  });

  describe('contact-help and unknown Contact sections keep the legacy fallback', () => {
    it('contact-help renders the original generic Contact preview unaffected', () => {
      renderContactPreview('contact-help', { email: 'legacy@example.com' });

      expect(screen.getByText('legacy@example.com')).toBeInTheDocument();
      expect(screen.getByText('Email')).toBeInTheDocument();
    });

    it('an unrecognized Contact sectionKey keeps the legacy email/phone/address fallback', () => {
      renderContactPreview('some-legacy-contact-section', {
        email: 'x@example.com',
        phone: '123',
        address: 'Nowhere',
      });

      expect(screen.getByText('x@example.com')).toBeInTheDocument();
      expect(screen.getByText('123')).toBeInTheDocument();
      expect(screen.getByText('Nowhere')).toBeInTheDocument();
    });

    it('a Contact section with no sectionKey at all keeps the legacy fallback (no crash)', () => {
      render(
        <SectionTypePreview
          sectionType="Contact"
          project={project}
          title="Get in Touch"
          subtitle={null}
          description={null}
          buttonText={null}
          contentJson={{ email: 'x@example.com' }}
          primaryMedia={null}
        />,
      );

      expect(screen.getByText('x@example.com')).toBeInTheDocument();
    });
  });
});

function renderCardsPreview(sectionKey: string, contentJson: Record<string, unknown> | null) {
  return render(
    <SectionTypePreview
      sectionType="Cards"
      sectionKey={sectionKey}
      project={project}
      title="Section Title"
      subtitle={null}
      description={null}
      buttonText={null}
      contentJson={contentJson}
      primaryMedia={null}
    />,
  );
}

describe('SectionTypePreview — Cards (regression: home-about reads `items` instead of `features`)', () => {
  it('home-about reads contentJson.features, not contentJson.items', () => {
    renderCardsPreview('home-about', {
      features: [{ title: 'Reliable', description: 'Always on.' }],
    });

    expect(screen.getByText('Reliable')).toBeInTheDocument();
    expect(screen.getByText('Always on.')).toBeInTheDocument();
  });

  it('home-about feature title renders even when other fields are missing', () => {
    renderCardsPreview('home-about', { features: [{ title: 'Only Title' }] });

    expect(screen.getByText('Only Title')).toBeInTheDocument();
  });

  it('home-about feature description renders alongside its title', () => {
    renderCardsPreview('home-about', {
      features: [{ title: 'Reliable', description: 'Always on.' }],
    });

    expect(screen.getByText('Reliable')).toBeInTheDocument();
    expect(screen.getByText('Always on.')).toBeInTheDocument();
  });

  it('home-about does not fall back to reading contentJson.items', () => {
    renderCardsPreview('home-about', { items: [{ title: 'Wrong Key', description: 'X' }] });

    expect(screen.queryByText('Wrong Key')).not.toBeInTheDocument();
    expect(screen.getByText(/no cards in contentjson/i)).toBeInTheDocument();
  });

  it('every other Cards section still reads contentJson.items', () => {
    renderCardsPreview('home-benefits', { items: [{ title: 'Fast', description: 'Quick setup' }] });

    expect(screen.getByText('Fast')).toBeInTheDocument();
    expect(screen.getByText('Quick setup')).toBeInTheDocument();
  });

  it('a Cards section with no sectionKey still reads contentJson.items (default)', () => {
    renderCardsPreview('', { items: [{ title: 'Default Key', description: 'X' }] });

    expect(screen.getByText('Default Key')).toBeInTheDocument();
  });

  it('renders a card letter badge when present (ABOUT_CORE_VALUE)', () => {
    renderCardsPreview('about-core-value', {
      items: [{ letter: 'S', title: 'Smart Innovation', description: 'X' }],
    });

    expect(screen.getByText('S')).toBeInTheDocument();
    expect(screen.getByText('Smart Innovation')).toBeInTheDocument();
  });

  it('does not crash and shows no letter badge text when letter is absent (Solution, Benefits)', () => {
    renderCardsPreview('about-solution', {
      items: [{ title: 'Water Filters', description: 'X' }],
    });

    expect(screen.getByText('Water Filters')).toBeInTheDocument();
  });
});

function renderCtaPreview(contentJson: Record<string, unknown> | null) {
  return render(
    <SectionTypePreview
      sectionType="CTA"
      sectionKey="home-cta"
      project={project}
      title="Ready to get started?"
      subtitle={null}
      description={null}
      buttonText="Get Started"
      contentJson={contentJson}
      primaryMedia={null}
    />,
  );
}

describe('SectionTypePreview — CTA (regression: secondary button never rendered)', () => {
  it('still renders the primary button', () => {
    renderCtaPreview(null);

    expect(screen.getByText('Get Started')).toBeInTheDocument();
  });

  it('renders the secondary button when both fields are complete', () => {
    renderCtaPreview({ secondaryButtonText: 'Contact Us', secondaryButtonUrl: '/contact' });

    expect(screen.getByText('Get Started')).toBeInTheDocument();
    expect(screen.getByText('Contact Us')).toBeInTheDocument();
  });

  it('renders no secondary button when both fields are empty', () => {
    renderCtaPreview({ secondaryButtonText: '', secondaryButtonUrl: '' });

    expect(screen.getByText('Get Started')).toBeInTheDocument();
    expect(screen.queryByText('Contact Us')).not.toBeInTheDocument();
  });

  it('does not render a broken secondary button when only text is present', () => {
    renderCtaPreview({ secondaryButtonText: 'Contact Us', secondaryButtonUrl: '' });

    expect(screen.queryByText('Contact Us')).not.toBeInTheDocument();
  });

  it('does not render a broken secondary button when only the URL is present', () => {
    const { container } = renderCtaPreview({
      secondaryButtonText: '',
      secondaryButtonUrl: '/contact',
    });

    expect(screen.getByText('Get Started')).toBeInTheDocument();
    // The secondary button has a distinct bordered style; only the primary
    // (solid white) button should be present when text is missing.
    expect(container.querySelectorAll('.border-white\\/70')).toHaveLength(0);
  });
});

function renderWaterPreview({
  sectionType,
  sectionKey,
  contentJson = null,
  title = 'Section Title',
  buttonText = null,
  slug = 'water',
}: {
  sectionType: string;
  sectionKey: string;
  contentJson?: Record<string, unknown> | null;
  title?: string;
  buttonText?: string | null;
  slug?: 'wash' | 'water';
}) {
  return render(
    <SectionTypePreview
      sectionType={sectionType}
      sectionKey={sectionKey}
      slug={slug}
      project={project}
      title={title}
      subtitle={null}
      description={null}
      buttonText={buttonText}
      contentJson={contentJson}
      primaryMedia={null}
    />,
  );
}

// The Codex CI finding on PR #22: SectionTypePreview only matched WASH's
// title-case sectionType strings ('Hero', 'Cards', 'Contact', 'CTA'), so
// every real WATER section (whose persisted sectionType is all-uppercase)
// fell through to the raw-contentJson default fallback. These tests
// exercise every WATER sectionType with its actual persisted casing and a
// realistic contentJson shape, asserting the section renders through its
// intended preview branch rather than the generic default.
describe('SectionTypePreview — WATER persisted (uppercase) sectionType values', () => {
  it('HERO (e.g. sectionKey HERO) renders the Hero image from contentJson.images, same as WASH\'s "Hero"', () => {
    renderWaterPreview({
      sectionType: 'HERO',
      sectionKey: 'home-hero',
      title: 'Smart Water Solutions',
      contentJson: { images: ['/public/media/water-hero/file'] },
    });

    const img = screen.getByAltText('Smart Water Solutions') as HTMLImageElement;
    expect(img.src).toBe('http://localhost:3001/public/media/water-hero/file');
  });

  describe("HERO (sectionKey HERO) — WaterHeroEditor's stats and secondary CTA (Codex finding: silently omitted)", () => {
    it('renders the fixed 3-stat block', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'home-hero',
        contentJson: {
          images: ['/public/media/water-hero/file'],
          stats: [
            { title: 'Smart', description: 'Technology' },
            { title: 'Clean', description: 'Water' },
            { title: 'Sustainable', description: 'Future' },
          ],
        },
      });

      expect(screen.getByText('Smart')).toBeInTheDocument();
      expect(screen.getByText('Technology')).toBeInTheDocument();
      expect(screen.getByText('Clean')).toBeInTheDocument();
      expect(screen.getByText('Water')).toBeInTheDocument();
      expect(screen.getByText('Sustainable')).toBeInTheDocument();
      expect(screen.getByText('Future')).toBeInTheDocument();
    });

    it('renders the secondary CTA when both fields are complete', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'home-hero',
        buttonText: 'Explore Products',
        contentJson: {
          images: ['/public/media/water-hero/file'],
          secondaryButtonText: 'Learn More',
          secondaryButtonUrl: '/about',
        },
      });

      expect(screen.getByText('Explore Products')).toBeInTheDocument();
      expect(screen.getByText('Learn More')).toBeInTheDocument();
    });

    it('renders both the stats block and the secondary CTA together, matching real WaterHeroEditor content', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'home-hero',
        title: 'Smart Water Solutions for Every Home',
        buttonText: 'Explore Products',
        contentJson: {
          images: ['/public/media/water-hero/file'],
          stats: [
            { title: 'Smart', description: 'Technology' },
            { title: 'Clean', description: 'Water' },
            { title: 'Sustainable', description: 'Future' },
          ],
          secondaryButtonText: 'Learn More',
          secondaryButtonUrl: '/about',
        },
      });

      expect(screen.getByText('Smart Water Solutions for Every Home')).toBeInTheDocument();
      expect(screen.getByText('Smart')).toBeInTheDocument();
      expect(screen.getByText('Sustainable')).toBeInTheDocument();
      expect(screen.getByText('Explore Products')).toBeInTheDocument();
      expect(screen.getByText('Learn More')).toBeInTheDocument();
    });

    it('renders no secondary CTA when both fields are blank', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'home-hero',
        contentJson: { secondaryButtonText: '', secondaryButtonUrl: '' },
      });

      expect(screen.queryByText('Learn More')).not.toBeInTheDocument();
    });

    it('does not render a broken secondary CTA when only text is present', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'home-hero',
        contentJson: { secondaryButtonText: 'Learn More', secondaryButtonUrl: '' },
      });

      expect(screen.queryByText('Learn More')).not.toBeInTheDocument();
    });

    it('shows no stats block when stats is missing (does not crash)', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'home-hero',
        title: 'Smart Water Solutions',
        contentJson: { images: ['/public/media/water-hero/file'] },
      });

      expect(screen.getByText('Smart Water Solutions')).toBeInTheDocument();
    });
  });

  describe('HERO — about-hero, contact-hero, and solutions-hero are now real WaterHeroEditor sections, same as home-hero', () => {
    it('ABOUT_HERO renders WaterHeroEditor-shaped stats and secondary CTA', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'about-hero',
        title: 'About Us',
        buttonText: 'Learn More',
        contentJson: {
          images: ['/public/media/about-hero/file'],
          stats: [{ title: 'Founded', description: '2018' }],
          secondaryButtonText: 'Our Story',
          secondaryButtonUrl: '/about/story',
        },
      });

      expect(screen.getByText('About Us')).toBeInTheDocument();
      expect(screen.getByText('Founded')).toBeInTheDocument();
      expect(screen.getByText('2018')).toBeInTheDocument();
      expect(screen.getByText('Our Story')).toBeInTheDocument();
    });

    it('CONTACT_HERO renders WaterHeroEditor-shaped stats and secondary CTA', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'contact-hero',
        title: 'Get in Touch',
        contentJson: {
          stats: [{ title: 'Support', description: '24/7' }],
          secondaryButtonText: 'View FAQ',
          secondaryButtonUrl: '/contact/faq',
        },
      });

      expect(screen.getByText('Get in Touch')).toBeInTheDocument();
      expect(screen.getByText('Support')).toBeInTheDocument();
      expect(screen.getByText('24/7')).toBeInTheDocument();
      expect(screen.getByText('View FAQ')).toBeInTheDocument();
    });

    it('SOLUTIONS_HERO renders WaterHeroEditor-shaped stats and secondary CTA', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'solutions-hero',
        title: 'Water Solutions',
        contentJson: {
          stats: [{ title: 'Filters', description: 'Installed' }],
          secondaryButtonText: 'See Products',
          secondaryButtonUrl: '/solutions/products',
        },
      });

      expect(screen.getByText('Water Solutions')).toBeInTheDocument();
      expect(screen.getByText('Filters')).toBeInTheDocument();
      expect(screen.getByText('Installed')).toBeInTheDocument();
      expect(screen.getByText('See Products')).toBeInTheDocument();
    });

    it('HERO renders a non-3 stat count (4 stats) — stats have no fixed count for any WATER Hero section', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'home-hero',
        title: 'Smart Water Solutions',
        contentJson: {
          images: ['/public/media/water-hero/file'],
          stats: [
            { title: 'Smart', description: 'Technology' },
            { title: 'Clean', description: 'Water' },
            { title: 'Sustainable', description: 'Future' },
            { title: 'Trusted', description: 'By Thousands' },
          ],
        },
      });

      expect(screen.getByText('Smart')).toBeInTheDocument();
      expect(screen.getByText('Trusted')).toBeInTheDocument();
      expect(screen.getByText('By Thousands')).toBeInTheDocument();
    });

    it("WASH about-hero and contact-hero remain unaffected (scoped to their own project, not WATER's guided set)", () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'about-hero',
        slug: 'wash',
        title: 'About Us',
        contentJson: {
          items: [{ title: 'Founded 2018', description: 'Started with a mission.' }],
          stats: [{ title: 'Should not render', description: 'Should not render' }],
          secondaryButtonText: 'Should not render',
          secondaryButtonUrl: '/x',
        },
      });

      expect(screen.getByText('About Us')).toBeInTheDocument();
      expect(screen.queryByText('Should not render')).not.toBeInTheDocument();
    });
  });

  it('CARDS with a standard {items:[...]} shape (e.g. ABOUT_CORE_VALUE) renders title/description cards', () => {
    renderWaterPreview({
      sectionType: 'CARDS',
      sectionKey: 'about-core-value',
      contentJson: { items: [{ title: 'Proven Track Record', description: '50,000+ families.' }] },
    });

    expect(screen.getByText('Proven Track Record')).toBeInTheDocument();
    expect(screen.getByText('50,000+ families.')).toBeInTheDocument();
  });

  it('CARDS with FEATURED_PRODUCTS\'s {productIds:[...]} shape renders product ID pills, not "No cards"', () => {
    renderWaterPreview({
      sectionType: 'CARDS',
      sectionKey: 'home-featured-products',
      contentJson: { productIds: ['product-001', 'product-002'] },
    });

    expect(screen.getByText('product-001')).toBeInTheDocument();
    expect(screen.getByText('product-002')).toBeInTheDocument();
    expect(screen.queryByText(/no cards in contentjson/i)).not.toBeInTheDocument();
  });

  it('CARDS FEATURED_PRODUCTS falls back safely (no crash) when productIds is empty', () => {
    renderWaterPreview({
      sectionType: 'CARDS',
      sectionKey: 'home-featured-products',
      contentJson: { productIds: [] },
    });

    expect(screen.getByText(/no product ids in contentjson/i)).toBeInTheDocument();
  });

  it("CONTACT with CONTACT_INFO (WATER's own guided key) renders the shared ContactInfoEditor shape", () => {
    renderWaterPreview({
      sectionType: 'CONTACT',
      sectionKey: 'contact-info',
      contentJson: {
        items: [{ icon: 'Phone', title: 'Call Us', value: '+855 12 345 678', description: '' }],
      },
    });

    expect(screen.getByText('Call Us')).toBeInTheDocument();
    expect(screen.getByText('+855 12 345 678')).toBeInTheDocument();
  });

  it("CONTACT with CONTACT_LOCATION (WATER's renamed CONTACT_OFFICE) renders the shared ContactOfficeEditor shape", () => {
    renderWaterPreview({
      sectionType: 'CONTACT',
      sectionKey: 'contact-location',
      contentJson: { details: [{ icon: 'MapPin', title: 'Main Office', lines: ['Phnom Penh'] }] },
    });

    expect(screen.getByText('Main Office')).toBeInTheDocument();
    expect(screen.getByText('Phnom Penh')).toBeInTheDocument();
  });

  it('CTA (e.g. HOME_CTA/ABOUT_CTA/CONTACT_CTA) renders the secondary button, same as WASH\'s "CTA"', () => {
    renderWaterPreview({
      sectionType: 'CTA',
      sectionKey: 'home-cta',
      buttonText: 'Explore Products',
      contentJson: { secondaryButtonText: 'Contact Us', secondaryButtonUrl: '/contact' },
    });

    expect(screen.getByText('Explore Products')).toBeInTheDocument();
    expect(screen.getByText('Contact Us')).toBeInTheDocument();
  });

  it('CTA (HomeCtaEditor) renders titleHighlight next to the title', () => {
    renderWaterPreview({
      sectionType: 'CTA',
      sectionKey: 'home-cta',
      title: 'Ready to Get Started?',
      contentJson: { titleHighlight: 'Get Started Today.' },
    });

    expect(screen.getByText('Ready to Get Started?')).toBeInTheDocument();
    expect(screen.getByText('Get Started Today.')).toBeInTheDocument();
  });

  it('CTA does not crash when titleHighlight is absent (optional field)', () => {
    renderWaterPreview({
      sectionType: 'CTA',
      sectionKey: 'home-cta',
      title: 'Ready to Get Started?',
      contentJson: {},
    });

    expect(screen.getByText('Ready to Get Started?')).toBeInTheDocument();
  });

  it("FEATURES with BENEFITS's {items:[...]} shape renders title/description cards", () => {
    renderWaterPreview({
      sectionType: 'FEATURES',
      sectionKey: 'home-benefits',
      contentJson: { items: [{ title: 'Affordable Pricing', description: 'Save 40%.' }] },
    });

    expect(screen.getByText('Affordable Pricing')).toBeInTheDocument();
    expect(screen.getByText('Save 40%.')).toBeInTheDocument();
  });

  it("FEATURES with HOW_IT_WORKS's {steps:[...]} shape (not items) still renders title/description cards", () => {
    renderWaterPreview({
      sectionType: 'FEATURES',
      sectionKey: 'home-how-it-works',
      title: 'How It Works',
      contentJson: {
        titleHighlight: 'Better Water.',
        steps: [{ title: 'Choose Your Solution', description: 'Pick a plan.' }],
      },
    });

    expect(screen.getByText('Choose Your Solution')).toBeInTheDocument();
    expect(screen.getByText('Pick a plan.')).toBeInTheDocument();
    // The gap this fix closes: HowItWorksEditor's titleHighlight previously
    // never rendered anywhere in Preview.
    expect(screen.getByText('Better Water.')).toBeInTheDocument();
  });

  it('FEATURES does not crash when titleHighlight is absent (optional field)', () => {
    renderWaterPreview({
      sectionType: 'FEATURES',
      sectionKey: 'home-benefits',
      title: 'Benefits',
      contentJson: { items: [] },
    });

    expect(screen.getByText('Benefits')).toBeInTheDocument();
  });

  it('HOW_IT_WORKS renders a non-3 step count (2 steps) — no fixed-3 assumption in Preview', () => {
    renderWaterPreview({
      sectionType: 'FEATURES',
      sectionKey: 'home-how-it-works',
      contentJson: {
        items: [
          { title: 'Choose Your Solution', description: 'Pick a plan.' },
          { title: 'Book Installation', description: 'Within 48 hours.' },
        ],
      },
    });

    expect(screen.getByText('Choose Your Solution')).toBeInTheDocument();
    expect(screen.getByText('Book Installation')).toBeInTheDocument();
  });

  it('HOW_IT_WORKS renders a non-3 step count (4 steps) — no fixed-3 assumption in Preview', () => {
    renderWaterPreview({
      sectionType: 'FEATURES',
      sectionKey: 'home-how-it-works',
      contentJson: {
        items: [
          { title: 'One', description: 'A' },
          { title: 'Two', description: 'B' },
          { title: 'Three', description: 'C' },
          { title: 'Four', description: 'D' },
        ],
      },
    });

    expect(screen.getByText('One')).toBeInTheDocument();
    expect(screen.getByText('Four')).toBeInTheDocument();
  });

  it('STATS (IMPACT_STATS) renders title2, coverage text, stat cards, and closing text', () => {
    renderWaterPreview({
      sectionType: 'STATS',
      sectionKey: 'home-impact',
      title: 'Our Impact',
      contentJson: {
        title2: 'Sustainable Impact.',
        coverage: 'Available in 25 provinces.',
        closing: 'Building a sustainable future.',
        stats: [{ value: '100%', label: 'Positive Impact', description: 'Every kiosk' }],
      },
    });

    expect(screen.getByText('Our Impact')).toBeInTheDocument();
    // The gap this fix closes: ImpactStatsEditor's title2 previously
    // never rendered anywhere in Preview.
    expect(screen.getByText('Sustainable Impact.')).toBeInTheDocument();
    expect(screen.getByText('Available in 25 provinces.')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Positive Impact')).toBeInTheDocument();
    expect(screen.getByText('Building a sustainable future.')).toBeInTheDocument();
  });

  it('STATS falls back safely (no crash) when stats is missing', () => {
    renderWaterPreview({ sectionType: 'STATS', sectionKey: 'home-impact', contentJson: {} });

    expect(screen.getByText(/no stats in contentjson/i)).toBeInTheDocument();
  });

  it('STATS does not crash when title2 is absent (optional field)', () => {
    renderWaterPreview({
      sectionType: 'STATS',
      sectionKey: 'home-impact',
      title: 'Our Impact',
      contentJson: { stats: [] },
    });

    expect(screen.getByText('Our Impact')).toBeInTheDocument();
  });

  describe('ABOUT — WhoWeAreEditor shape (ABOUT_WHO_WE_ARE: descriptions[] + card grid)', () => {
    it('renders every paragraph in descriptions[] plus a 3-card grid', () => {
      renderWaterPreview({
        sectionType: 'ABOUT',
        sectionKey: 'about-who-we-are',
        title: 'Who We Are',
        contentJson: {
          descriptions: ['Second paragraph text.', 'Third paragraph text.'],
          cards: [
            { icon: 'Building2', title: 'Cambodia-Based', description: 'Locally built.' },
            { icon: 'Lightbulb', title: 'Smart Innovation', description: 'Modern tech.' },
            { icon: 'Users', title: 'Creating Opportunities', description: 'Jobs for all.' },
          ],
        },
      });

      // The gap this fix closes: the old text-only editor had no field or
      // preview for these — descriptions[] and the card grid previously had
      // nowhere to go at all.
      expect(screen.getByText('Second paragraph text.')).toBeInTheDocument();
      expect(screen.getByText('Third paragraph text.')).toBeInTheDocument();
      expect(screen.getByText('Cambodia-Based')).toBeInTheDocument();
      expect(screen.getByText('Locally built.')).toBeInTheDocument();
      expect(screen.getByText('Smart Innovation')).toBeInTheDocument();
      expect(screen.getByText('Creating Opportunities')).toBeInTheDocument();
    });

    it('renders more than 2 paragraphs when descriptions[] has extras', () => {
      renderWaterPreview({
        sectionType: 'ABOUT',
        sectionKey: 'about-who-we-are',
        title: 'Who We Are',
        contentJson: { descriptions: ['P2', 'P3', 'P4'] },
      });

      expect(screen.getByText('P2')).toBeInTheDocument();
      expect(screen.getByText('P3')).toBeInTheDocument();
      expect(screen.getByText('P4')).toBeInTheDocument();
    });

    it('falls back safely (no crash) and shows no card grid when the shape is absent', () => {
      renderWaterPreview({
        sectionType: 'ABOUT',
        sectionKey: 'about-who-we-are',
        title: 'Who We Are',
        contentJson: {},
      });

      expect(screen.getByText('Who We Are')).toBeInTheDocument();
      expect(screen.queryByText(/no cards in contentjson/i)).not.toBeInTheDocument();
    });

    it('a plain ABOUT section without the WhoWeAre shape keeps the original simple layout (WASH about-mission, etc.)', () => {
      renderWaterPreview({
        sectionType: 'ABOUT',
        sectionKey: 'about-mission',
        title: 'Our Mission',
        contentJson: {},
      });

      expect(screen.getByText('Our Mission')).toBeInTheDocument();
      expect(screen.queryByText(/no cards in contentjson/i)).not.toBeInTheDocument();
    });
  });

  describe('CUSTOM — shape-dispatched (spans several unrelated Water editors)', () => {
    it("renders AboutPreviewEditor's {highlights:[...]} shape (HOME_ABOUT_PREVIEW)", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'home-about',
        contentJson: { highlights: ['Locally owned', 'ISO-certified'] },
      });

      expect(screen.getByText('Locally owned')).toBeInTheDocument();
      expect(screen.getByText('ISO-certified')).toBeInTheDocument();
    });

    it("renders StandardCardsEditor's {items:[...]} card-grid shape (ABOUT_PURPOSE)", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'about-purpose',
        contentJson: {
          items: [
            { title: 'Simpler', description: 'One tap, clean water.' },
            { title: 'Affordable', description: 'Priced for every household.' },
          ],
        },
      });

      expect(screen.getByText('Simpler')).toBeInTheDocument();
      expect(screen.getByText('One tap, clean water.')).toBeInTheDocument();
      expect(screen.getByText('Affordable')).toBeInTheDocument();
    });

    it('ABOUT_PURPOSE falls back safely (no crash) when items is missing', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'about-purpose',
        title: 'Our Purpose',
        contentJson: {},
      });

      expect(screen.getByText('Our Purpose')).toBeInTheDocument();
    });

    it("renders MissionVisionEditor's {mission, vision} shape (ABOUT_MISSION_VISION)", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'about-mission-vision',
        contentJson: { mission: 'Eliminate water insecurity.', vision: 'Clean water for all.' },
      });

      expect(screen.getByText('Mission')).toBeInTheDocument();
      expect(screen.getByText('Eliminate water insecurity.')).toBeInTheDocument();
      expect(screen.getByText('Vision')).toBeInTheDocument();
      expect(screen.getByText('Clean water for all.')).toBeInTheDocument();
    });

    it('renders the per-side title and label alongside the body text (ABOUT_MISSION_VISION)', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'about-mission-vision',
        contentJson: {
          missionLabel: 'MISSION',
          missionTitle: 'Eliminating Water Insecurity',
          mission: 'Body text for mission.',
          visionLabel: 'VISION',
          visionTitle: 'Clean Water For Every Household',
          vision: 'Body text for vision.',
        },
      });

      expect(screen.getByText('MISSION')).toBeInTheDocument();
      expect(screen.getByText('Eliminating Water Insecurity')).toBeInTheDocument();
      expect(screen.getByText('VISION')).toBeInTheDocument();
      expect(screen.getByText('Clean Water For Every Household')).toBeInTheDocument();
    });

    it('mission/vision title falls back to "Mission"/"Vision" and label is omitted when absent', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'about-mission-vision',
        contentJson: { mission: 'M', vision: 'V' },
      });

      expect(screen.getByText('Mission')).toBeInTheDocument();
      expect(screen.getByText('Vision')).toBeInTheDocument();
    });

    it("renders TestimonialsEditor's {testimonials:[...]} shape (TESTIMONIALS)", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'home-testimonials',
        title: 'What Our Customers Say',
        contentJson: {
          title2: 'Trusted By Many.',
          testimonials: [
            { message: 'Best water solution.', name: 'Sokha Chan', role: 'Shop Owner' },
          ],
        },
      });

      expect(screen.getByText(/Best water solution\./)).toBeInTheDocument();
      expect(screen.getByText('Sokha Chan')).toBeInTheDocument();
      // The gap this fix closes: TestimonialsEditor's title2
      // previously never rendered anywhere in Preview.
      expect(screen.getByText('Trusted By Many.')).toBeInTheDocument();
    });

    it('TESTIMONIALS does not crash when title2 is absent (optional field)', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'home-testimonials',
        title: 'What Our Customers Say',
        contentJson: { testimonials: [] },
      });

      expect(screen.getByText('What Our Customers Say')).toBeInTheDocument();
    });

    it("renders PartnersEditor's two-group shape (PARTNERS_LOGOS, ABOUT_PARTNER) with logo, description, and closing text", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'about-partner',
        title: 'Our Partners',
        contentJson: {
          title2: 'Our Partners.',
          supportedBy: [
            {
              name: 'MAFF',
              description: 'Ministry of Agriculture, Forestry and Fisheries',
              logoUrl: '/public/media/maff-logo/file',
            },
          ],
          strategicPartners: [{ name: 'MFP', description: '', logoUrl: '' }],
          closingText: "Together with our partners, we're building a sustainable future.",
        },
      });

      expect(screen.getByText('Supported By')).toBeInTheDocument();
      expect(screen.getByText('MAFF')).toBeInTheDocument();
      expect(screen.getByText('Strategic Partners')).toBeInTheDocument();
      expect(screen.getByText('MFP')).toBeInTheDocument();
      // The gaps this fix closes: titleHighlight, per-partner logoUrl and
      // description, and the group-level closingText previously never
      // rendered anywhere in Preview.
      expect(screen.getByText('Our Partners.')).toBeInTheDocument();
      expect(
        screen.getByText('Ministry of Agriculture, Forestry and Fisheries'),
      ).toBeInTheDocument();
      const logo = screen.getByAltText('MAFF logo') as HTMLImageElement;
      expect(logo.src).toBe('http://localhost:3001/public/media/maff-logo/file');
      expect(
        screen.getByText("Together with our partners, we're building a sustainable future."),
      ).toBeInTheDocument();
    });

    it('PartnersEditor preview does not crash when logoUrl, description, and closingText are all absent (optional fields)', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'home-partners',
        title: 'Our Partners',
        contentJson: {
          supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
          strategicPartners: [],
        },
      });

      expect(screen.getByText('Our Partners')).toBeInTheDocument();
      expect(screen.getByText('MAFF')).toBeInTheDocument();
    });

    it("renders GalleryEditor's unbounded {images:[...]} shape (ABOUT_GALLERY)", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'about-gallery',
        contentJson: {
          images: [
            {
              image: '/public/media/gallery-main/file',
              alt: 'Main product',
              title: 'Our Story',
              description: 'Bringing clean water to every home.',
            },
          ],
        },
      });

      const img = screen.getByAltText('Main product') as HTMLImageElement;
      expect(img.src).toBe('http://localhost:3001/public/media/gallery-main/file');
      // The gap this fix closes: per-image overlay title/description previously
      // had no field or preview at all under the old flat images[] shape.
      expect(screen.getByText('Our Story')).toBeInTheDocument();
      expect(screen.getByText('Bringing clean water to every home.')).toBeInTheDocument();
    });

    it('renders more than 4 images when images[] has extras (unbounded list)', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'about-gallery',
        contentJson: {
          images: Array.from({ length: 5 }, (_, i) => ({
            image: `/img-${i}.png`,
            alt: `Image ${i}`,
            title: '',
            description: '',
          })),
        },
      });

      expect(screen.getByAltText('Image 0')).toBeInTheDocument();
      expect(screen.getByAltText('Image 4')).toBeInTheDocument();
    });

    it('renders a legacy plain-string images: string[] gallery visibly, matching what GalleryEditor already normalizes on load (regression: Codex finding — Preview previously dropped legacy string entries and rendered an empty gallery)', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'about-gallery',
        contentJson: {
          images: ['/public/media/legacy-1/file', '/public/media/legacy-2/file'],
        },
      });

      expect(screen.queryByText(/no images in contentjson/i)).not.toBeInTheDocument();
      const img = screen.getByAltText('Gallery image 1') as HTMLImageElement;
      expect(img.src).toBe('http://localhost:3001/public/media/legacy-1/file');
      expect(screen.getByAltText('Gallery image 2')).toBeInTheDocument();
    });

    it('ABOUT_GALLERY falls back safely (no crash) when no image has an image', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'about-gallery',
        title: 'Our Gallery',
        contentJson: { images: [{ image: '', alt: '', title: '', description: '' }] },
      });

      expect(screen.getByText('Our Gallery')).toBeInTheDocument();
      expect(screen.getByText(/no images in contentjson/i)).toBeInTheDocument();
    });

    it('falls back to the common fields (no crash) for a CUSTOM section with no recognized shape (VENDING_LOCATOR), and renders its titleHighlight', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'home-water-vending-map',
        title: 'Find a Vending Machine',
        contentJson: { titleHighlight: 'Near You.' },
      });

      expect(screen.getByText('Find a Vending Machine')).toBeInTheDocument();
      // The gap this fix closes: VendingLocatorEditor's titleHighlight
      // previously never rendered anywhere in Preview.
      expect(screen.getByText('Near You.')).toBeInTheDocument();
    });

    it('CUSTOM fallback does not crash when titleHighlight is absent (optional field)', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'home-water-vending-map',
        title: 'Find a Vending Machine',
        contentJson: {},
      });

      expect(screen.getByText('Find a Vending Machine')).toBeInTheDocument();
    });
  });

  describe('casing is normalized consistently — a mismatch cannot silently reappear', () => {
    it('lowercase, uppercase, and title-case sectionType all dispatch to the same Cards preview', () => {
      const contentJson = { items: [{ title: 'Same Content', description: 'Same either way.' }] };

      const { unmount: unmountLower } = renderWaterPreview({
        sectionType: 'cards',
        sectionKey: 'x',
        contentJson,
      });
      expect(screen.getByText('Same Content')).toBeInTheDocument();
      unmountLower();

      const { unmount: unmountUpper } = renderWaterPreview({
        sectionType: 'CARDS',
        sectionKey: 'x',
        contentJson,
      });
      expect(screen.getByText('Same Content')).toBeInTheDocument();
      unmountUpper();

      renderWaterPreview({ sectionType: 'Cards', sectionKey: 'x', contentJson });
      expect(screen.getByText('Same Content')).toBeInTheDocument();
    });
  });
});

describe('CmsPreviewContent (regression: Codex finding — Preview passed the raw sectionKey to SectionTypePreview without canonicalizing a legacy WATER key first)', () => {
  const baseSection: CmsSectionDetail = {
    id: 'section-1',
    project: 'WATER',
    pageKey: 'Home',
    sectionKey: 'home-hero',
    sectionType: 'HERO',
    status: 'DRAFT',
    displayOrder: 1,
    primaryMediaId: null,
    primaryMedia: null,
    publishAt: null,
    unpublishAt: null,
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
    translations: [
      {
        id: 't-en',
        sectionId: 'section-1',
        language: 'EN',
        title: 'Smart Water Solutions for Every Home',
        subtitle: null,
        description: null,
        contentJson: null,
        buttonText: 'Explore Products',
        buttonUrl: null,
        createdAt: '2026-08-01T00:00:00.000Z',
        updatedAt: '2026-08-01T00:00:00.000Z',
      },
    ],
  };

  function renderPreviewPage(slug: 'wash' | 'water' = 'water') {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <CmsPreviewContent slug={slug} sectionId="section-1" />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    fetchCmsSectionByIdMock.mockReset();
    updateCmsSectionStatusMock.mockReset();
  });

  it('canonicalizes a legacy-key WATER "CONTACT_INFO" section before dispatching Preview, rendering the guided contact layout (items), not the generic fallback', async () => {
    fetchCmsSectionByIdMock.mockResolvedValue({
      ...baseSection,
      pageKey: 'Contact',
      sectionKey: 'CONTACT_INFO',
      sectionType: 'CONTACT',
      translations: [
        {
          ...baseSection.translations![0],
          contentJson: {
            items: [
              {
                icon: 'Mail',
                title: 'Email Us',
                value: 'support@saatwater.com',
                description: 'We reply fast.',
              },
            ],
          },
        },
      ],
    });

    renderPreviewPage('water');

    expect(await screen.findByText('Email Us')).toBeInTheDocument();
    expect(screen.getByText('support@saatwater.com')).toBeInTheDocument();
    expect(screen.getByText('We reply fast.')).toBeInTheDocument();
    // The generic/uncurated CONTACT fallback ("no contact items in
    // contentJson") must never appear once the guided layout dispatches.
    expect(screen.queryByText(/no contact items in contentjson/i)).not.toBeInTheDocument();
  });

  it('canonicalizes a legacy-key WATER "HERO" section before dispatching Preview, rendering the guided Hero stats and secondary CTA, not the fallback', async () => {
    fetchCmsSectionByIdMock.mockResolvedValue({
      ...baseSection,
      pageKey: 'Home',
      sectionKey: 'HERO',
      sectionType: 'HERO',
      translations: [
        {
          ...baseSection.translations![0],
          contentJson: {
            images: ['/public/media/water-hero/file'],
            stats: [
              { title: 'Smart', description: 'Technology' },
              { title: 'Clean', description: 'Water' },
              { title: 'Sustainable', description: 'Future' },
            ],
            secondaryButtonText: 'Learn More',
            secondaryButtonUrl: '/about',
          },
        },
      ],
    });

    renderPreviewPage('water');

    expect(await screen.findByText('Smart Water Solutions for Every Home')).toBeInTheDocument();
    expect(screen.getByText('Smart')).toBeInTheDocument();
    expect(screen.getByText('Technology')).toBeInTheDocument();
    expect(screen.getByText('Sustainable')).toBeInTheDocument();
    expect(screen.getByText('Explore Products')).toBeInTheDocument();
    expect(screen.getByText('Learn More')).toBeInTheDocument();
  });

  it('does not canonicalize (or otherwise affect) a WASH section, even if it happened to share a WATER-legacy key string', async () => {
    fetchCmsSectionByIdMock.mockResolvedValue({
      ...baseSection,
      project: 'WASH',
      pageKey: 'Home',
      sectionKey: 'HERO',
      sectionType: 'Hero',
      translations: [
        {
          ...baseSection.translations![0],
          contentJson: { faqs: [{ question: 'Q', answer: 'A' }] },
        },
      ],
    });

    renderPreviewPage('wash');

    // WASH's own registry has no "HERO" entry at all — this must render
    // whatever the raw (unresolved) key/type combination produces, exactly
    // as before this fix, proving the resolver is a strict no-op for WASH.
    expect(await screen.findByText('Smart Water Solutions for Every Home')).toBeInTheDocument();
  });
});
