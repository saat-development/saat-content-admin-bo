import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

function renderAboutPreview(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="CUSTOM"
      sectionKey="HOME_ABOUT_PREVIEW"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('AboutPreviewEditor (via StructuredContentEditor + WATER "HOME_ABOUT_PREVIEW")', () => {
  it('selects the guided editor for WATER + HOME_ABOUT_PREVIEW', () => {
    renderAboutPreview('', () => {});

    expect(screen.getByText('Checklist Items')).toBeInTheDocument();
  });

  it('does not show the raw JSON textarea', () => {
    renderAboutPreview('', () => {});

    expect(
      screen.queryByPlaceholderText('Optional structured content for this section type, as JSON.'),
    ).not.toBeInTheDocument();
  });

  it('shows an empty state with no checklist items yet', () => {
    renderAboutPreview('', () => {});

    expect(screen.getByText(/no checklist items yet/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/checklist item 1/i)).not.toBeInTheDocument();
  });

  it('adding a Checklist Item calls onChange with one blank item serialized', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderAboutPreview('', onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Checklist Item' }));

    expect(onChange).toHaveBeenCalledWith(JSON.stringify({ checklistItems: [''] }, null, 2));
  });

  it('editing a checklist item value serializes it into contentJson', () => {
    const onChange = vi.fn();
    renderAboutPreview(JSON.stringify({ checklistItems: [''] }), onChange);

    fireEvent.change(screen.getByLabelText(/checklist item 1/i), {
      target: { value: 'Reliable service' },
    });

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ checklistItems: ['Reliable service'] }, null, 2),
    );
  });

  it('removing a checklist item works', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderAboutPreview(
      JSON.stringify({ checklistItems: ['Reliable service', 'Smart monitoring'] }),
      onChange,
    );

    const [firstRemove] = screen.getAllByRole('button', { name: 'Remove' });
    await user.click(firstRemove);

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ checklistItems: ['Smart monitoring'] }, null, 2),
    );
  });

  it('hydrates three existing checklist items from stored contentJson', () => {
    renderAboutPreview(
      JSON.stringify({
        checklistItems: ['Reliable service', 'Smart monitoring', 'Easy access'],
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('Reliable service')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Smart monitoring')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Easy access')).toBeInTheDocument();
  });

  it('handles null-like/empty contentJson without crashing', () => {
    expect(() => renderAboutPreview('', () => {})).not.toThrow();
    expect(() => renderAboutPreview('   ', () => {})).not.toThrow();
    expect(() => renderAboutPreview('{}', () => {})).not.toThrow();
    expect(() => renderAboutPreview('not json at all', () => {})).not.toThrow();
  });

  it('handles contentJson with no checklistItems key by showing the empty state', () => {
    renderAboutPreview(JSON.stringify({ someOtherField: 'value' }), () => {});

    expect(screen.getByText(/no checklist items yet/i)).toBeInTheDocument();
  });

  it('preserves unrelated legacy contentJson keys when editing checklistItems', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderAboutPreview(JSON.stringify({ checklistItems: ['A'], legacyField: 'keep me' }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Checklist Item' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall)).toEqual({
      legacyField: 'keep me',
      checklistItems: ['A', ''],
    });
  });

  it('only renders the Checklist Items field — no title/description/button/media controls', () => {
    renderAboutPreview(JSON.stringify({ checklistItems: ['Reliable service'] }), () => {});

    expect(screen.queryByLabelText(/^title$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^subtitle$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^description$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/button text/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/button url/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/primary media/i)).not.toBeInTheDocument();
  });

  it('never serializes title/description/buttonText/primaryMediaId into contentJson', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderAboutPreview('', onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Checklist Item' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const parsed = JSON.parse(lastCall) as Record<string, unknown>;
    expect(Object.keys(parsed)).toEqual(['checklistItems']);
  });

  it('does NOT dispatch the WATER About Preview editor for slug="wash", even with the same sectionKey', () => {
    renderAboutPreview('', () => {}, 'wash');

    expect(screen.queryByText('Checklist Items')).not.toBeInTheDocument();
  });

  it("also dispatches for the About page's ABOUT_PURPOSE section (same checklist editor, reused)", () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="ABOUT_PURPOSE"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.getByText('Checklist Items')).toBeInTheDocument();
  });

  it('other WATER Home sections (e.g. HERO) still use the existing generic fallback, not this editor', () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="SOME_UNMAPPED_SECTION"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByText('Checklist Items')).not.toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Optional structured content for this section type, as JSON.'),
    ).toBeInTheDocument();
  });
});
