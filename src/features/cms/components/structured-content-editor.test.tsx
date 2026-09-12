import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from './structured-content-editor';

function renderEditor(sectionType: string, value: string, onChange: (value: string) => void) {
  return render(
    <StructuredContentEditor sectionType={sectionType} value={value} onChange={onChange} />,
  );
}

describe('StructuredContentEditor', () => {
  it('shows a guided FAQ editor with no raw JSON visible for section type FAQ', () => {
    renderEditor('FAQ', '', vi.fn());

    expect(screen.getByText(/no questions yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('adds a guided FAQ item and emits valid {faqs:[...]} JSON, matching what saatwash-fe already reads', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderEditor('FAQ', '', onChange);

    await user.click(screen.getByRole('button', { name: /add question/i }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ faqs: [{ question: '', answer: '' }] }, null, 2),
    );
  });

  it('lets the admin type into a guided field without ever seeing JSON syntax', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = renderEditor(
      'FAQ',
      JSON.stringify({ faqs: [{ question: '', answer: '' }] }),
      onChange,
    );

    const questionInput = screen.getByPlaceholderText(/how often should i replace the filter/i);
    await user.type(questionInput, 'Is it safe?');

    rerender(
      <StructuredContentEditor
        sectionType="FAQ"
        value={JSON.stringify({ faqs: [{ question: 'Is it safe?', answer: '' }] })}
        onChange={onChange}
      />,
    );

    expect(screen.getByDisplayValue('Is it safe?')).toBeInTheDocument();
    expect(onChange).toHaveBeenCalled();
  });

  it('removes a guided card item and clears the value once none remain', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderEditor(
      'Cards',
      JSON.stringify({ items: [{ title: 'Fast', description: 'Quick setup' }] }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: /remove card/i }));

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('falls back to a raw JSON textarea for section types without a guided editor', () => {
    renderEditor('Hero', '', vi.fn());

    expect(screen.getByPlaceholderText(/optional structured content/i)).toBeInTheDocument();
    expect(screen.getByText(/doesn't have a guided editor yet/i)).toBeInTheDocument();
  });

  it('falls back to raw JSON instead of discarding content that predates the guided editor', () => {
    renderEditor('FAQ', JSON.stringify({ custom: 'legacy shape not faqs[]' }), vi.fn());

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveValue(JSON.stringify({ custom: 'legacy shape not faqs[]' }));
    expect(screen.getByText(/isn't in the guided editor's format/i)).toBeInTheDocument();
  });

  it('preserves unrelated root-level contentJson properties when editing a guided item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderEditor(
      'FAQ',
      JSON.stringify({ faqs: [{ question: 'Q1', answer: '' }], trackingId: 'abc-123' }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: /remove question/i }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ trackingId: 'abc-123', faqs: [] }, null, 2),
    );
  });

  it('associates every guided field with its label for screen readers', () => {
    renderEditor('FAQ', JSON.stringify({ faqs: [{ question: '', answer: '' }] }), vi.fn());

    expect(screen.getByLabelText('Question')).toBeInTheDocument();
    expect(screen.getByLabelText('Answer')).toBeInTheDocument();
  });

  it('keeps guided field labels unique per row when there are multiple items', () => {
    renderEditor(
      'Cards',
      JSON.stringify({
        items: [
          { title: '', description: '' },
          { title: '', description: '' },
        ],
      }),
      vi.fn(),
    );

    const titleInputs = screen.getAllByLabelText('Title');
    expect(titleInputs).toHaveLength(2);
    expect(titleInputs[0].id).not.toBe(titleInputs[1].id);
  });

  it('preserves unrelated root-level contentJson properties when adding a guided item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderEditor('Cards', JSON.stringify({ items: [], trackingId: 'abc-123' }), onChange);

    await user.click(screen.getByRole('button', { name: /add card/i }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ trackingId: 'abc-123', items: [{ title: '', description: '' }] }, null, 2),
    );
  });
});
