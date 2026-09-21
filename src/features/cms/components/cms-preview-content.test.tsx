import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SectionTypePreview } from './cms-preview-content';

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

  it('about-hero is unaffected: no trustItems/secondary CTA assumed for its {items:[...]} shape', () => {
    render(
      <SectionTypePreview
        sectionType="Hero"
        sectionKey="about-hero"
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

  it('contact-hero is unaffected: no trustItems/secondary CTA rendered for a text-only Hero section', () => {
    render(
      <SectionTypePreview
        sectionType="Hero"
        sectionKey="contact-hero"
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
}: {
  sectionType: string;
  sectionKey: string;
  contentJson?: Record<string, unknown> | null;
  title?: string;
  buttonText?: string | null;
}) {
  return render(
    <SectionTypePreview
      sectionType={sectionType}
      sectionKey={sectionKey}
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
      sectionKey: 'HERO',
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
        sectionKey: 'HERO',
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
        sectionKey: 'HERO',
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
        sectionKey: 'HERO',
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
        sectionKey: 'HERO',
        contentJson: { secondaryButtonText: '', secondaryButtonUrl: '' },
      });

      expect(screen.queryByText('Learn More')).not.toBeInTheDocument();
    });

    it('does not render a broken secondary CTA when only text is present', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'HERO',
        contentJson: { secondaryButtonText: 'Learn More', secondaryButtonUrl: '' },
      });

      expect(screen.queryByText('Learn More')).not.toBeInTheDocument();
    });

    it('shows no stats block when stats is missing (does not crash)', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'HERO',
        title: 'Smart Water Solutions',
        contentJson: { images: ['/public/media/water-hero/file'] },
      });

      expect(screen.getByText('Smart Water Solutions')).toBeInTheDocument();
    });
  });

  describe('HERO — sections that are NOT a real Hero editor never show trustItems/stats/secondary CTA', () => {
    it('ABOUT_HERO (StandardCardsEditor content) ignores stray Hero-editor-shaped fields', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'ABOUT_HERO',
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

    it('CONTACT_HERO (text-only, no contentJson) ignores stray Hero-editor-shaped fields', () => {
      renderWaterPreview({
        sectionType: 'HERO',
        sectionKey: 'CONTACT_HERO',
        title: 'Get in Touch',
        contentJson: {
          stats: [{ title: 'Should not render', description: 'Should not render' }],
          secondaryButtonText: 'Should not render',
          secondaryButtonUrl: '/x',
        },
      });

      expect(screen.getByText('Get in Touch')).toBeInTheDocument();
      expect(screen.queryByText('Should not render')).not.toBeInTheDocument();
    });
  });

  it('CARDS with a standard {items:[...]} shape (e.g. ABOUT_CORE_VALUE) renders title/description cards', () => {
    renderWaterPreview({
      sectionType: 'CARDS',
      sectionKey: 'ABOUT_CORE_VALUE',
      contentJson: { items: [{ title: 'Proven Track Record', description: '50,000+ families.' }] },
    });

    expect(screen.getByText('Proven Track Record')).toBeInTheDocument();
    expect(screen.getByText('50,000+ families.')).toBeInTheDocument();
  });

  it('CARDS with FEATURED_PRODUCTS\'s {productIds:[...]} shape renders product ID pills, not "No cards"', () => {
    renderWaterPreview({
      sectionType: 'CARDS',
      sectionKey: 'FEATURED_PRODUCTS',
      contentJson: { productIds: ['product-001', 'product-002'] },
    });

    expect(screen.getByText('product-001')).toBeInTheDocument();
    expect(screen.getByText('product-002')).toBeInTheDocument();
    expect(screen.queryByText(/no cards in contentjson/i)).not.toBeInTheDocument();
  });

  it('CARDS FEATURED_PRODUCTS falls back safely (no crash) when productIds is empty', () => {
    renderWaterPreview({
      sectionType: 'CARDS',
      sectionKey: 'FEATURED_PRODUCTS',
      contentJson: { productIds: [] },
    });

    expect(screen.getByText(/no product ids in contentjson/i)).toBeInTheDocument();
  });

  it("CONTACT with CONTACT_INFO (WATER's own guided key) renders the shared ContactInfoEditor shape", () => {
    renderWaterPreview({
      sectionType: 'CONTACT',
      sectionKey: 'CONTACT_INFO',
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
      sectionKey: 'CONTACT_LOCATION',
      contentJson: { details: [{ icon: 'MapPin', title: 'Main Office', lines: ['Phnom Penh'] }] },
    });

    expect(screen.getByText('Main Office')).toBeInTheDocument();
    expect(screen.getByText('Phnom Penh')).toBeInTheDocument();
  });

  it('CTA (e.g. HOME_CTA/ABOUT_CTA/CONTACT_CTA) renders the secondary button, same as WASH\'s "CTA"', () => {
    renderWaterPreview({
      sectionType: 'CTA',
      sectionKey: 'HOME_CTA',
      buttonText: 'Explore Products',
      contentJson: { secondaryButtonText: 'Contact Us', secondaryButtonUrl: '/contact' },
    });

    expect(screen.getByText('Explore Products')).toBeInTheDocument();
    expect(screen.getByText('Contact Us')).toBeInTheDocument();
  });

  it('CTA (HomeCtaEditor) renders titleHighlight next to the title', () => {
    renderWaterPreview({
      sectionType: 'CTA',
      sectionKey: 'HOME_CTA',
      title: 'Ready to Get Started?',
      contentJson: { titleHighlight: 'Get Started Today.' },
    });

    expect(screen.getByText('Ready to Get Started?')).toBeInTheDocument();
    expect(screen.getByText('Get Started Today.')).toBeInTheDocument();
  });

  it('CTA does not crash when titleHighlight is absent (optional field)', () => {
    renderWaterPreview({
      sectionType: 'CTA',
      sectionKey: 'HOME_CTA',
      title: 'Ready to Get Started?',
      contentJson: {},
    });

    expect(screen.getByText('Ready to Get Started?')).toBeInTheDocument();
  });

  it("FEATURES with BENEFITS's {items:[...]} shape renders title/description cards", () => {
    renderWaterPreview({
      sectionType: 'FEATURES',
      sectionKey: 'BENEFITS',
      contentJson: { items: [{ title: 'Affordable Pricing', description: 'Save 40%.' }] },
    });

    expect(screen.getByText('Affordable Pricing')).toBeInTheDocument();
    expect(screen.getByText('Save 40%.')).toBeInTheDocument();
  });

  it("FEATURES with HOW_IT_WORKS's {steps:[...]} shape (not items) still renders title/description cards", () => {
    renderWaterPreview({
      sectionType: 'FEATURES',
      sectionKey: 'HOW_IT_WORKS',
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
      sectionKey: 'BENEFITS',
      title: 'Benefits',
      contentJson: { items: [] },
    });

    expect(screen.getByText('Benefits')).toBeInTheDocument();
  });

  it('STATS (IMPACT_STATS) renders titleHighlight, coverage text, stat cards, and closing text', () => {
    renderWaterPreview({
      sectionType: 'STATS',
      sectionKey: 'IMPACT_STATS',
      title: 'Our Impact',
      contentJson: {
        titleHighlight: 'Sustainable Impact.',
        coverageText: 'Available in 25 provinces.',
        closingText: 'Building a sustainable future.',
        stats: [{ value: '100%', label: 'Positive Impact', description: 'Every kiosk' }],
      },
    });

    expect(screen.getByText('Our Impact')).toBeInTheDocument();
    // The gap this fix closes: ImpactStatsEditor's titleHighlight previously
    // never rendered anywhere in Preview.
    expect(screen.getByText('Sustainable Impact.')).toBeInTheDocument();
    expect(screen.getByText('Available in 25 provinces.')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Positive Impact')).toBeInTheDocument();
    expect(screen.getByText('Building a sustainable future.')).toBeInTheDocument();
  });

  it('STATS falls back safely (no crash) when stats is missing', () => {
    renderWaterPreview({ sectionType: 'STATS', sectionKey: 'IMPACT_STATS', contentJson: {} });

    expect(screen.getByText(/no stats in contentjson/i)).toBeInTheDocument();
  });

  it('STATS does not crash when titleHighlight is absent (optional field)', () => {
    renderWaterPreview({
      sectionType: 'STATS',
      sectionKey: 'IMPACT_STATS',
      title: 'Our Impact',
      contentJson: { stats: [] },
    });

    expect(screen.getByText('Our Impact')).toBeInTheDocument();
  });

  describe('CUSTOM — shape-dispatched (spans several unrelated Water editors)', () => {
    it("renders AboutPreviewEditor's {checklistItems:[...]} shape (HOME_ABOUT_PREVIEW, ABOUT_PURPOSE)", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'ABOUT_PURPOSE',
        contentJson: { checklistItems: ['Locally owned', 'ISO-certified'] },
      });

      expect(screen.getByText('Locally owned')).toBeInTheDocument();
      expect(screen.getByText('ISO-certified')).toBeInTheDocument();
    });

    it("renders MissionVisionEditor's {mission, vision} shape (ABOUT_MISSION_VISION)", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'ABOUT_MISSION_VISION',
        contentJson: { mission: 'Eliminate water insecurity.', vision: 'Clean water for all.' },
      });

      expect(screen.getByText('Mission')).toBeInTheDocument();
      expect(screen.getByText('Eliminate water insecurity.')).toBeInTheDocument();
      expect(screen.getByText('Vision')).toBeInTheDocument();
      expect(screen.getByText('Clean water for all.')).toBeInTheDocument();
    });

    it("renders TestimonialsEditor's {testimonials:[...]} shape (TESTIMONIALS)", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'TESTIMONIALS',
        title: 'What Our Customers Say',
        contentJson: {
          titleHighlight: 'Trusted By Many.',
          testimonials: [
            { message: 'Best water solution.', name: 'Sokha Chan', role: 'Shop Owner' },
          ],
        },
      });

      expect(screen.getByText(/Best water solution\./)).toBeInTheDocument();
      expect(screen.getByText('Sokha Chan')).toBeInTheDocument();
      // The gap this fix closes: TestimonialsEditor's titleHighlight
      // previously never rendered anywhere in Preview.
      expect(screen.getByText('Trusted By Many.')).toBeInTheDocument();
    });

    it('TESTIMONIALS does not crash when titleHighlight is absent (optional field)', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'TESTIMONIALS',
        title: 'What Our Customers Say',
        contentJson: { testimonials: [] },
      });

      expect(screen.getByText('What Our Customers Say')).toBeInTheDocument();
    });

    it("renders PartnersEditor's two-group shape (PARTNERS_LOGOS, ABOUT_PARTNER) with logo, description, and closing text", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'ABOUT_PARTNER',
        title: 'Our Partners',
        contentJson: {
          titleHighlight: 'Our Partners.',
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
        sectionKey: 'PARTNERS_LOGOS',
        title: 'Our Partners',
        contentJson: {
          supportedBy: [{ name: 'MAFF', description: '', logoUrl: '' }],
          strategicPartners: [],
        },
      });

      expect(screen.getByText('Our Partners')).toBeInTheDocument();
      expect(screen.getByText('MAFF')).toBeInTheDocument();
    });

    it("renders GalleryEditor's {images:[...]} shape (ABOUT_GALLERY)", () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'ABOUT_GALLERY',
        contentJson: { images: ['/public/media/gallery-1/file'] },
      });

      const img = screen.getByAltText('Gallery image 1') as HTMLImageElement;
      expect(img.src).toBe('http://localhost:3001/public/media/gallery-1/file');
    });

    it('falls back to the common fields (no crash) for a CUSTOM section with no recognized shape (VENDING_LOCATOR), and renders its titleHighlight', () => {
      renderWaterPreview({
        sectionType: 'CUSTOM',
        sectionKey: 'VENDING_LOCATOR',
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
        sectionKey: 'VENDING_LOCATOR',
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
