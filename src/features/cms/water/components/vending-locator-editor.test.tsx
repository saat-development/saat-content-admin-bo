import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

function renderVendingLocator(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="CUSTOM"
      sectionKey="home-water-vending-map"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('WATER Home VENDING_LOCATOR (via StructuredContentEditor)', () => {
  it('dispatches the guided Vending Locator editor for WATER + HOME + VENDING_LOCATOR', () => {
    renderVendingLocator('', () => {});

    expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH, even with the same sectionKey', () => {
    renderVendingLocator('', () => {}, 'wash');

    expect(screen.queryByLabelText('Title Highlight')).not.toBeInTheDocument();
  });

  it('exposes only the title highlight — no location list, since the map data is external', () => {
    renderVendingLocator('', () => {});

    expect(screen.queryByRole('button', { name: /add location/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/latitude|longitude|address/i)).not.toBeInTheDocument();
  });

  it('hydrates the existing title highlight from stored contentJson', () => {
    renderVendingLocator(JSON.stringify({ titleHighlight: 'Near You.' }), () => {});

    expect(screen.getByDisplayValue('Near You.')).toBeInTheDocument();
  });

  it('editing the title highlight serializes it into contentJson', () => {
    const onChange = vi.fn();
    renderVendingLocator('', onChange);

    fireEvent.change(screen.getByLabelText('Title Highlight'), {
      target: { value: 'Near You.' },
    });

    expect(onChange).toHaveBeenCalledWith(JSON.stringify({ titleHighlight: 'Near You.' }, null, 2));
  });

  it('handles empty/null-like/malformed contentJson without crashing', () => {
    expect(() => renderVendingLocator('', () => {})).not.toThrow();
    expect(() => renderVendingLocator('{}', () => {})).not.toThrow();
    expect(() => renderVendingLocator('not json', () => {})).not.toThrow();
  });

  it('preserves unrelated legacy contentJson keys', () => {
    const onChange = vi.fn();
    renderVendingLocator(JSON.stringify({ legacyField: 'keep me' }), onChange);

    fireEvent.change(screen.getByLabelText('Title Highlight'), {
      target: { value: 'Near You.' },
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).legacyField).toBe('keep me');
  });

  it('other WATER sections (HOME_CTA) remain unaffected', () => {
    render(
      <StructuredContentEditor
        sectionType="CTA"
        sectionKey="home-cta"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByText(/map data is external/i)).not.toBeInTheDocument();
  });
});
