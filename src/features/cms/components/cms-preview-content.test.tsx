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
