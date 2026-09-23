import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

/**
 * WATER Home FAQ needs no new project-specific code: saatwash-fe's own
 * FAQ section already uses `sectionType: 'FAQ'`, and StructuredContentEditor
 * already has a project-agnostic guided FAQ editor (jsonKey "faqs", fields
 * question/answer) that activates for ANY project whose sectionType is
 * exactly "FAQ". WATER's FAQ entry (water-sections.ts) also declares
 * sectionType: 'FAQ', and saatwater-fe's FAQSection.tsx stores exactly
 * { question, answer } per item — the same shape — so it is already fully
 * supported. These tests confirm that, without adding a new editor.
 */
function renderFaq(value: string, onChange: (value: string) => void) {
  return render(
    <StructuredContentEditor
      sectionType="FAQ"
      sectionKey="home-faq"
      slug="water"
      value={value}
      onChange={onChange}
    />,
  );
}

describe('WATER Home FAQ (already supported by the existing generic FAQ editor)', () => {
  it('dispatches the guided FAQ editor for WATER + HOME + FAQ (sectionType-based, no new code needed)', () => {
    renderFaq('', () => {});

    expect(screen.getByRole('button', { name: '+ Add Question' })).toBeInTheDocument();
  });

  it('hydrates existing Water FAQ questions/answers', () => {
    renderFaq(
      JSON.stringify({
        faqs: [
          {
            question: 'How often should filters be replaced?',
            answer: 'Every 3-6 months depending on usage.',
          },
        ],
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('How often should filters be replaced?')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Every 3-6 months depending on usage.')).toBeInTheDocument();
  });

  it('adding a question serializes into the "faqs" jsonKey', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFaq(JSON.stringify({ faqs: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Question' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ faqs: [{ question: '', answer: '' }] }, null, 2),
    );
  });

  it('handles empty/malformed contentJson without crashing', () => {
    expect(() => renderFaq('', () => {})).not.toThrow();
    expect(() => renderFaq('{}', () => {})).not.toThrow();
    expect(() => renderFaq('not json', () => {})).not.toThrow();
  });
});
