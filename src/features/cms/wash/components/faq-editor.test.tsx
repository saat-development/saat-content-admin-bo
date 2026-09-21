import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

function renderFaq(value: string, onChange: (value: string) => void) {
  return render(
    <StructuredContentEditor
      sectionType="FAQ"
      sectionKey="home-faq"
      slug="wash"
      value={value}
      onChange={onChange}
    />,
  );
}

describe('FaqEditor (via StructuredContentEditor + sectionKey "home-faq")', () => {
  it('loads existing faqs[]', () => {
    renderFaq(
      JSON.stringify({
        faqs: [{ question: 'How long does shipping take?', answer: '3-5 business days.' }],
      }),
      vi.fn(),
    );

    expect(screen.getByDisplayValue('How long does shipping take?')).toBeInTheDocument();
    expect(screen.getByDisplayValue('3-5 business days.')).toBeInTheDocument();
    expect(screen.getByText('Question 1')).toBeInTheDocument();
  });

  it('adding a Question appends a blank faq entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFaq(JSON.stringify({ faqs: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Question' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ faqs: [{ question: '', answer: '' }] }, null, 2),
    );
  });

  it('editing the Question updates that faq entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFaq(JSON.stringify({ faqs: [{ question: '', answer: 'Yes.' }] }), onChange);

    await user.type(screen.getByLabelText('Question'), 'Q');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ faqs: [{ question: 'Q', answer: 'Yes.' }] }, null, 2),
    );
  });

  it('editing the Answer updates that faq entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFaq(JSON.stringify({ faqs: [{ question: 'Is it safe?', answer: '' }] }), onChange);

    await user.type(screen.getByLabelText('Answer'), 'A');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ faqs: [{ question: 'Is it safe?', answer: 'A' }] }, null, 2),
    );
  });

  it('removing a Question removes only that entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFaq(
      JSON.stringify({
        faqs: [
          { question: 'Keep', answer: 'Keep answer' },
          { question: 'Drop', answer: 'Drop answer' },
        ],
      }),
      onChange,
    );

    const cards = screen.getAllByText(/Question \d/);
    const secondCard = cards[1].closest('div')!;
    await user.click(within(secondCard).getByRole('button', { name: 'Remove Question' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ faqs: [{ question: 'Keep', answer: 'Keep answer' }] }, null, 2),
    );
  });

  it('saved output always uses `faqs`, never `items` or `features`', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFaq(JSON.stringify({ faqs: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Question' }));

    const [[savedJson]] = onChange.mock.calls;
    const parsed = JSON.parse(savedJson);
    expect(parsed).toHaveProperty('faqs');
    expect(parsed).not.toHaveProperty('items');
    expect(parsed).not.toHaveProperty('features');
  });

  it('preserves unrelated contentJson keys when editing faqs', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFaq(
      JSON.stringify({
        faqs: [{ question: 'Q', answer: 'A' }],
        futureField: 'keep me',
      }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: '+ Add Question' }));

    const [[savedJson]] = onChange.mock.calls;
    expect(JSON.parse(savedJson)).toEqual({
      futureField: 'keep me',
      faqs: [
        { question: 'Q', answer: 'A' },
        { question: '', answer: '' },
      ],
    });
  });

  it('falls back to raw JSON for a shape that is not `{ faqs: [...] }`', () => {
    renderFaq(JSON.stringify({ items: [{ title: 'A', description: 'B' }] }), vi.fn());

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveValue(JSON.stringify({ items: [{ title: 'A', description: 'B' }] }));
    expect(screen.queryByRole('button', { name: /\+ Add/ })).not.toBeInTheDocument();
  });
});
