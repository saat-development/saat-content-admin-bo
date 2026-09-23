import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

function renderBenefits(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="FEATURES"
      sectionKey="home-benefits"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('WATER Home BENEFITS (via StructuredContentEditor + StandardCardsEditor)', () => {
  it('selects the guided Cards editor for WATER + HOME + BENEFITS', () => {
    renderBenefits('', () => {});

    expect(screen.getByRole('button', { name: '+ Add Benefit' })).toBeInTheDocument();
  });

  it('does not show the raw JSON textarea', () => {
    renderBenefits('', () => {});

    expect(
      screen.queryByPlaceholderText('Optional structured content for this section type, as JSON.'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('Optional structured content for this section, as JSON.'),
    ).not.toBeInTheDocument();
  });

  it('shows an empty state with no benefits yet', () => {
    renderBenefits('', () => {});

    expect(screen.getByText(/no benefits yet/i)).toBeInTheDocument();
  });

  it('adding a Benefit calls onChange with one blank {title, description} item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderBenefits(JSON.stringify({ items: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ items: [{ title: '', description: '' }] }, null, 2),
    );
  });

  it('removing a benefit works', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderBenefits(
      JSON.stringify({
        items: [
          { title: 'Clean, Safe Water', description: 'Advanced filtration.' },
          { title: 'Smart Technology', description: 'App-based monitoring.' },
        ],
      }),
      onChange,
    );

    const [firstRemove] = screen.getAllByRole('button', { name: 'Remove Benefit' });
    await user.click(firstRemove);

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { items: [{ title: 'Smart Technology', description: 'App-based monitoring.' }] },
        null,
        2,
      ),
    );
  });

  it('editing a benefit title/description serializes into contentJson under "items"', () => {
    const onChange = vi.fn();
    renderBenefits(JSON.stringify({ items: [{ title: '', description: '' }] }), onChange);

    fireEvent.change(screen.getAllByLabelText('Title')[0], {
      target: { value: 'Clean, Safe Water' },
    });

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ items: [{ title: 'Clean, Safe Water', description: '' }] }, null, 2),
    );

    fireEvent.change(screen.getAllByLabelText('Description')[0], {
      target: { value: 'Advanced multi-stage filtration.' },
    });

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { items: [{ title: '', description: 'Advanced multi-stage filtration.' }] },
        null,
        2,
      ),
    );
  });

  it('hydrates 4 existing benefit cards from stored contentJson', () => {
    renderBenefits(
      JSON.stringify({
        items: [
          { title: 'Clean, Safe Water', description: 'Advanced filtration.' },
          { title: 'Smart Technology', description: 'App-based monitoring.' },
          { title: 'Reliable Solutions', description: 'Always-on machines.' },
          { title: 'Sustainable', description: 'Eco-friendly design.' },
        ],
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('Clean, Safe Water')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Smart Technology')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Reliable Solutions')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Sustainable')).toBeInTheDocument();
  });

  it('handles null-like/empty/missing contentJson without crashing', () => {
    expect(() => renderBenefits('', () => {})).not.toThrow();
    expect(() => renderBenefits('   ', () => {})).not.toThrow();
    expect(() => renderBenefits('{}', () => {})).not.toThrow();
    expect(() => renderBenefits('not json at all', () => {})).not.toThrow();
    expect(() => renderBenefits(JSON.stringify({ someOtherField: 1 }), () => {})).not.toThrow();
  });

  it('preserves unrelated legacy contentJson keys when editing benefits', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderBenefits(
      JSON.stringify({ items: [{ title: 'A', description: 'B' }], legacyField: 'keep me' }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall)).toEqual({
      legacyField: 'keep me',
      items: [
        { title: 'A', description: 'B' },
        { title: '', description: '' },
      ],
    });
  });

  it('does not add an icon field — icons stay frontend-owned', () => {
    renderBenefits(JSON.stringify({ items: [{ title: 'A', description: 'B' }] }), () => {});

    expect(screen.queryByLabelText(/icon/i)).not.toBeInTheDocument();
  });

  it('never uses the "features" jsonKey for BENEFITS (that belongs to home-about only)', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderBenefits(JSON.stringify({ items: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const parsed = JSON.parse(lastCall) as Record<string, unknown>;
    expect(parsed).toHaveProperty('items');
    expect(parsed).not.toHaveProperty('features');
  });

  it('for slug="wash", dispatches WASH\'s own independent "home-benefits" config (not a WATER-editor leak) — both projects happen to use the same key string and itemLabel', () => {
    renderBenefits('', () => {}, 'wash');

    // WASH has its own pre-existing "home-benefits" -> { itemLabel: 'Benefit' }
    // entry (wash-standard-card-sections.ts), independent of WATER's. Both
    // resolve through StandardCardsEditor, so the button text is identical —
    // that's coincidence, not cross-project leakage.
    expect(screen.getByRole('button', { name: '+ Add Benefit' })).toBeInTheDocument();
  });

  it('other WATER sections (e.g. home-about) still use their own editor, not this one', () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="home-about"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByRole('button', { name: '+ Add Benefit' })).not.toBeInTheDocument();
    expect(screen.getByText('Checklist Items')).toBeInTheDocument();
  });

  it('other WATER Home sections without a mapping still use the generic fallback', () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="SOME_UNMAPPED_SECTION"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByRole('button', { name: '+ Add Benefit' })).not.toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Optional structured content for this section type, as JSON.'),
    ).toBeInTheDocument();
  });
});
