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
      sectionKey="HOW_IT_WORKS"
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
        sectionKey="BENEFITS"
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
        sectionKey="HOME_ABOUT_PREVIEW"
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
        sectionKey="FEATURED_PRODUCTS"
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

  it('always renders exactly 3 fixed step slots with no Add/Remove controls', () => {
    renderHowItWorks('', () => {});

    expect(screen.getByText('Step 1')).toBeInTheDocument();
    expect(screen.getByText('Step 2')).toBeInTheDocument();
    expect(screen.getByText('Step 3')).toBeInTheDocument();
    expect(screen.queryByText('Step 4')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add step/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /remove step/i })).not.toBeInTheDocument();
  });

  it('renders only title/description per step — no icon or step-number field', () => {
    renderHowItWorks('', () => {});

    expect(screen.queryByLabelText(/icon/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/number/i)).not.toBeInTheDocument();
    expect(screen.getAllByLabelText('Title')).toHaveLength(3);
    expect(screen.getAllByLabelText('Description')).toHaveLength(3);
  });

  it('hydrates the 3 real Water steps and the title highlight from stored contentJson', () => {
    renderHowItWorks(
      JSON.stringify({ titleHighlight: 'Better Water.', steps: realWaterSteps }),
      () => {},
    );

    expect(screen.getByDisplayValue('Better Water.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Choose Your Solution')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Select the water solution that fits.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Get Clean Water')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Enjoy & Save')).toBeInTheDocument();
  });

  it('editing the title highlight serializes it into contentJson', () => {
    const onChange = vi.fn();
    renderHowItWorks(JSON.stringify({ titleHighlight: '', steps: realWaterSteps }), onChange);

    fireEvent.change(screen.getByLabelText('Title Highlight'), {
      target: { value: 'Better Water.' },
    });

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ titleHighlight: 'Better Water.', steps: realWaterSteps }, null, 2),
    );
  });

  it('editing a step title serializes it into the correct step, leaving others unchanged', () => {
    const onChange = vi.fn();
    renderHowItWorks(
      JSON.stringify({ titleHighlight: 'Better Water.', steps: realWaterSteps }),
      onChange,
    );

    fireEvent.change(screen.getAllByLabelText('Title')[1], {
      target: { value: 'Updated Step Two' },
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const parsed = JSON.parse(lastCall);
    expect(parsed.steps[0].title).toBe('Choose Your Solution');
    expect(parsed.steps[1].title).toBe('Updated Step Two');
    expect(parsed.steps[2].title).toBe('Enjoy & Save');
  });

  it('handles undefined/null-like/empty contentJson without crashing, showing 3 blank steps', () => {
    const { unmount: unmount1 } = renderHowItWorks('', () => {});
    unmount1();
    const { unmount: unmount2 } = renderHowItWorks('   ', () => {});
    unmount2();
    const { unmount: unmount3 } = renderHowItWorks('not json at all', () => {});
    unmount3();

    renderHowItWorks('{}', () => {});
    expect(screen.getByText('Step 1')).toBeInTheDocument();
    expect(screen.getByText('Step 3')).toBeInTheDocument();
  });

  it('pads a malformed/incomplete steps array up to exactly 3 without crashing', () => {
    renderHowItWorks(JSON.stringify({ steps: [{ title: 'Only one' }] }), () => {});

    expect(screen.getByDisplayValue('Only one')).toBeInTheDocument();
    expect(screen.getByText('Step 2')).toBeInTheDocument();
    expect(screen.getByText('Step 3')).toBeInTheDocument();
  });

  it('truncates a steps array longer than 3 down to exactly 3', () => {
    renderHowItWorks(
      JSON.stringify({
        steps: [
          { title: 'One', description: 'A' },
          { title: 'Two', description: 'B' },
          { title: 'Three', description: 'C' },
          { title: 'Four', description: 'D' },
        ],
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('Three')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('Four')).not.toBeInTheDocument();
    expect(screen.queryByText('Step 4')).not.toBeInTheDocument();
  });

  it('ignores non-array/malformed steps values (e.g. steps as a string) and falls back to 3 blanks', () => {
    renderHowItWorks(JSON.stringify({ steps: 'oops' }), () => {});

    expect(screen.getByText('Step 1')).toBeInTheDocument();
    expect(screen.getByText('Step 3')).toBeInTheDocument();
  });

  it('preserves unrelated legacy contentJson keys when editing', () => {
    const onChange = vi.fn();
    renderHowItWorks(
      JSON.stringify({
        titleHighlight: 'Better Water.',
        steps: realWaterSteps,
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
    expect(parsed.steps[0].title).toBe('Updated Step One');
  });

  it('does not add a media/image field for steps — the section has no images in the frontend', () => {
    renderHowItWorks(JSON.stringify({ steps: realWaterSteps }), () => {});

    expect(screen.queryByText(/primary media/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/image/i)).not.toBeInTheDocument();
  });
});
