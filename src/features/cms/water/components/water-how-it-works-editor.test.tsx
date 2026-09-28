import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

function renderHowItWorks(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="FEATURES"
      sectionKey="home-how-it-works"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

const realWaterSteps = [
  { title: 'Choose Your Solution', description: 'Select the water solution that fits.' },
  { title: 'Get Clean Water', description: 'Our smart tech delivers clean, safe water.' },
  { title: 'Enjoy & Save', description: 'Enjoy quality water while saving.' },
];

describe('WATER Home HOW_IT_WORKS (via StructuredContentEditor)', () => {
  it('dispatches the guided How It Works editor for WATER + HOME + HOW_IT_WORKS', () => {
    renderHowItWorks('', () => {});

    expect(screen.getByText('Steps')).toBeInTheDocument();
    expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH HOW_IT_WORKS, even with the same sectionKey', () => {
    renderHowItWorks('', () => {}, 'wash');

    expect(screen.queryByText('Steps')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Title Highlight')).not.toBeInTheDocument();
  });

  it('is isolated from other WATER sections: BENEFITS still uses its own editor', () => {
    render(
      <StructuredContentEditor
        sectionType="FEATURES"
        sectionKey="home-benefits"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByLabelText('Title Highlight')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ Add Benefit' })).toBeInTheDocument();
  });

  it('is isolated from other WATER sections: HOME_ABOUT_PREVIEW still uses its own editor', () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="home-about"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByLabelText('Title Highlight')).not.toBeInTheDocument();
    expect(screen.getByText('Checklist Items')).toBeInTheDocument();
  });

  it('is isolated from other WATER sections: FEATURED_PRODUCTS still uses its own editor', () => {
    render(
      <StructuredContentEditor
        sectionType="CARDS"
        sectionKey="home-featured-products"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByLabelText('Title Highlight')).not.toBeInTheDocument();
    expect(screen.getByText('Featured Products')).toBeInTheDocument();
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

    expect(screen.queryByText('Steps')).not.toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Optional structured content for this section type, as JSON.'),
    ).toBeInTheDocument();
  });

  it('renders zero step rows and a "no steps yet" hint when contentJson has none', () => {
    renderHowItWorks('', () => {});

    expect(screen.queryByText('Step 1')).not.toBeInTheDocument();
    expect(screen.getByText(/No steps yet/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ Add Step' })).toBeInTheDocument();
  });

  it('"+ Add Step" appends a blank step row', () => {
    const onChange = vi.fn();
    renderHowItWorks(JSON.stringify({ items: [] }), onChange);

    fireEvent.click(screen.getByRole('button', { name: '+ Add Step' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).items).toEqual([{ title: '', description: '' }]);
  });

  it('"Remove Step" removes only that row', () => {
    const onChange = vi.fn();
    renderHowItWorks(JSON.stringify({ items: realWaterSteps }), onChange);

    fireEvent.click(screen.getAllByRole('button', { name: 'Remove Step' })[1]);

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const items = JSON.parse(lastCall).items;
    expect(items).toHaveLength(2);
    expect(items[0].title).toBe('Choose Your Solution');
    expect(items[1].title).toBe('Enjoy & Save');
  });

  it('renders any number of steps — 1, 2, or 4+ — not just 3', () => {
    renderHowItWorks(
      JSON.stringify({
        items: [
          { title: 'A', description: '1' },
          { title: 'B', description: '2' },
          { title: 'C', description: '3' },
          { title: 'D', description: '4' },
        ],
      }),
      () => {},
    );

    expect(screen.getByText('Step 1')).toBeInTheDocument();
    expect(screen.getByText('Step 4')).toBeInTheDocument();
    expect(screen.queryByText('Step 5')).not.toBeInTheDocument();
  });

  it('renders only title/description per step — no icon or step-number field', () => {
    renderHowItWorks(JSON.stringify({ items: realWaterSteps }), () => {});

    expect(screen.queryByLabelText(/icon/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/number/i)).not.toBeInTheDocument();
    expect(screen.getAllByLabelText('Title')).toHaveLength(3);
    expect(screen.getAllByLabelText('Description')).toHaveLength(3);
  });

  it('hydrates the 3 real Water items and the title highlight from stored contentJson', () => {
    renderHowItWorks(
      JSON.stringify({ titleHighlight: 'Better Water.', items: realWaterSteps }),
      () => {},
    );

    expect(screen.getByDisplayValue('Better Water.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Choose Your Solution')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Select the water solution that fits.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Get Clean Water')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Enjoy & Save')).toBeInTheDocument();
  });

  it('migrates legacy steps into items on load, and stops persisting the old key on save (regression: previously silently deleted these values)', () => {
    const onChange = vi.fn();
    renderHowItWorks(
      JSON.stringify({ titleHighlight: 'Better Water.', steps: realWaterSteps }),
      onChange,
    );

    expect(screen.getByDisplayValue('Choose Your Solution')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Get Clean Water')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Enjoy & Save')).toBeInTheDocument();

    fireEvent.change(screen.getAllByLabelText('Title')[0], { target: { value: 'Updated' } });

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.items[0].title).toBe('Updated');
    expect(lastCall.steps).toBeUndefined();
  });

  it('editing the title highlight serializes it into contentJson', () => {
    const onChange = vi.fn();
    renderHowItWorks(JSON.stringify({ titleHighlight: '', items: realWaterSteps }), onChange);

    fireEvent.change(screen.getByLabelText('Title Highlight'), {
      target: { value: 'Better Water.' },
    });

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ titleHighlight: 'Better Water.', items: realWaterSteps }, null, 2),
    );
  });

  it('editing a step title serializes it into the correct step, leaving others unchanged', () => {
    const onChange = vi.fn();
    renderHowItWorks(
      JSON.stringify({ titleHighlight: 'Better Water.', items: realWaterSteps }),
      onChange,
    );

    fireEvent.change(screen.getAllByLabelText('Title')[1], {
      target: { value: 'Updated Step Two' },
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const parsed = JSON.parse(lastCall);
    expect(parsed.items[0].title).toBe('Choose Your Solution');
    expect(parsed.items[1].title).toBe('Updated Step Two');
    expect(parsed.items[2].title).toBe('Enjoy & Save');
  });

  it('handles undefined/null-like/empty contentJson without crashing, showing zero items', () => {
    const { unmount: unmount1 } = renderHowItWorks('', () => {});
    unmount1();
    const { unmount: unmount2 } = renderHowItWorks('   ', () => {});
    unmount2();
    const { unmount: unmount3 } = renderHowItWorks('not json at all', () => {});
    unmount3();

    renderHowItWorks('{}', () => {});
    expect(screen.queryByText('Step 1')).not.toBeInTheDocument();
    expect(screen.getByText(/No steps yet/)).toBeInTheDocument();
  });

  it('keeps a single-item items array as-is, without padding it up to 3', () => {
    renderHowItWorks(
      JSON.stringify({ items: [{ title: 'Only one', description: 'X' }] }),
      () => {},
    );

    expect(screen.getByDisplayValue('Only one')).toBeInTheDocument();
    expect(screen.queryByText('Step 2')).not.toBeInTheDocument();
  });

  it('keeps a 4-item items array as-is, without truncating it down to 3', () => {
    renderHowItWorks(
      JSON.stringify({
        items: [
          { title: 'One', description: 'A' },
          { title: 'Two', description: 'B' },
          { title: 'Three', description: 'C' },
          { title: 'Four', description: 'D' },
        ],
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('Three')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Four')).toBeInTheDocument();
    expect(screen.getByText('Step 4')).toBeInTheDocument();
  });

  it('ignores non-array/malformed items values (e.g. items as a string) and falls back to zero items', () => {
    renderHowItWorks(JSON.stringify({ items: 'oops' }), () => {});

    expect(screen.queryByText('Step 1')).not.toBeInTheDocument();
    expect(screen.getByText(/No steps yet/)).toBeInTheDocument();
  });

  it('preserves unrelated legacy contentJson keys when editing', () => {
    const onChange = vi.fn();
    renderHowItWorks(
      JSON.stringify({
        titleHighlight: 'Better Water.',
        items: realWaterSteps,
        legacyField: 'keep me',
      }),
      onChange,
    );

    fireEvent.change(screen.getAllByLabelText('Title')[0], {
      target: { value: 'Updated Step One' },
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const parsed = JSON.parse(lastCall);
    expect(parsed.legacyField).toBe('keep me');
    expect(parsed.items[0].title).toBe('Updated Step One');
  });

  it('does not add a media/image field for items — the section has no images in the frontend', () => {
    renderHowItWorks(JSON.stringify({ items: realWaterSteps }), () => {});

    expect(screen.queryByText(/primary media/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/image/i)).not.toBeInTheDocument();
  });
});
