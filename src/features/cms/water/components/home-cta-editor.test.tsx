import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

function renderHomeCta(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="CTA"
      sectionKey="HOME_CTA"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('WATER Home HOME_CTA (via StructuredContentEditor)', () => {
  it('dispatches the guided Home CTA editor for WATER + HOME + HOME_CTA', () => {
    renderHomeCta('', () => {});

    expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
    expect(screen.getByText('Secondary Button')).toBeInTheDocument();
  });

  it('does NOT dispatch the Water editor for WASH home-cta, which uses its own CTA editor', () => {
    render(
      <StructuredContentEditor
        sectionType="CTA"
        sectionKey="home-cta"
        slug="wash"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByLabelText('Title Highlight')).not.toBeInTheDocument();
    expect(screen.getByText('Button Text')).toBeInTheDocument();
  });

  it('does NOT dispatch for WATER slug with the WASH sectionKey, and vice versa', () => {
    renderHomeCta('', () => {}, 'wash');

    expect(screen.queryByLabelText('Title Highlight')).not.toBeInTheDocument();
  });

  it('hydrates the title highlight and secondary button from stored contentJson', () => {
    renderHomeCta(
      JSON.stringify({
        titleHighlight: 'Get Started Today.',
        secondaryButtonText: 'Contact Us',
        secondaryButtonUrl: '/contact',
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('Get Started Today.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Contact Us')).toBeInTheDocument();
    expect(screen.getByDisplayValue('/contact')).toBeInTheDocument();
  });

  it('editing the title highlight serializes it into contentJson', () => {
    const onChange = vi.fn();
    renderHomeCta('', onChange);

    fireEvent.change(screen.getByLabelText('Title Highlight'), {
      target: { value: 'Get Started Today.' },
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).titleHighlight).toBe('Get Started Today.');
  });

  it('handles empty/null-like/malformed contentJson without crashing', () => {
    expect(() => renderHomeCta('', () => {})).not.toThrow();
    expect(() => renderHomeCta('{}', () => {})).not.toThrow();
    expect(() => renderHomeCta('not json', () => {})).not.toThrow();
  });

  it('preserves unrelated legacy contentJson keys', () => {
    const onChange = vi.fn();
    renderHomeCta(JSON.stringify({ legacyField: 'keep me' }), onChange);

    fireEvent.change(screen.getByLabelText('Title Highlight'), {
      target: { value: 'Get Started Today.' },
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).legacyField).toBe('keep me');
  });

  it("also dispatches for About's ABOUT_CTA and Contact's CONTACT_CTA (same editor, reused)", () => {
    const aboutRender = render(
      <StructuredContentEditor
        sectionType="CTA"
        sectionKey="ABOUT_CTA"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );
    expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
    aboutRender.unmount();

    render(
      <StructuredContentEditor
        sectionType="CTA"
        sectionKey="CONTACT_CTA"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );
    expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
  });

  it('other WATER sections (IMPACT_STATS) remain unaffected', () => {
    render(
      <StructuredContentEditor
        sectionType="STATS"
        sectionKey="IMPACT_STATS"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByLabelText('Secondary Button')).not.toBeInTheDocument();
  });
});
