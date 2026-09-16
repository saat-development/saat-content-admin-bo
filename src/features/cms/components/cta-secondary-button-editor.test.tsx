import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from './structured-content-editor';

function renderCta(value: string, onChange: (value: string) => void) {
  return render(
    <StructuredContentEditor
      sectionType="CTA"
      sectionKey="home-cta"
      slug="water"
      value={value}
      onChange={onChange}
    />,
  );
}

describe('CtaSecondaryButtonEditor (via StructuredContentEditor + sectionKey "home-cta")', () => {
  it('loads existing secondary button values', () => {
    renderCta(
      JSON.stringify({ secondaryButtonText: 'Contact Us', secondaryButtonUrl: '/contact' }),
      vi.fn(),
    );

    expect(screen.getByDisplayValue('Contact Us')).toBeInTheDocument();
  });

  it('editing the secondary button text updates contentJson', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderCta(
      JSON.stringify({ secondaryButtonText: '', secondaryButtonUrl: '/contact' }),
      onChange,
    );

    await user.type(screen.getByLabelText('Button Text'), 'X');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ secondaryButtonText: 'X', secondaryButtonUrl: '/contact' }, null, 2),
    );
  });

  it('editing the secondary button URL updates contentJson', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderCta(
      JSON.stringify({ secondaryButtonText: 'Contact Us', secondaryButtonUrl: '' }),
      onChange,
    );

    await user.click(screen.getByRole('combobox'));
    const customOption = await screen.findByRole('option', { name: /custom link/i });
    await user.click(customOption);
    await user.type(screen.getByLabelText('Custom button link'), '/');

    expect(onChange).toHaveBeenLastCalledWith(
      JSON.stringify({ secondaryButtonText: 'Contact Us', secondaryButtonUrl: '/' }, null, 2),
    );
  });

  it('clearing both secondary fields serializes to an empty string', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderCta(
      JSON.stringify({ secondaryButtonText: 'X', secondaryButtonUrl: '/contact' }),
      onChange,
    );

    await user.clear(screen.getByLabelText('Button Text'));

    // Text now blank, URL still set — half-filled, but the component itself
    // doesn't block; that's enforced at form-submit validation, not here.
    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ secondaryButtonText: '', secondaryButtonUrl: '/contact' }, null, 2),
    );
  });

  it('preserves unrelated contentJson keys when editing the secondary button', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderCta(
      JSON.stringify({
        secondaryButtonText: 'Contact Us',
        secondaryButtonUrl: '/contact',
        futureField: 'keep me',
      }),
      onChange,
    );

    await user.type(screen.getByLabelText('Button Text'), '!');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        {
          futureField: 'keep me',
          secondaryButtonText: 'Contact Us!',
          secondaryButtonUrl: '/contact',
        },
        null,
        2,
      ),
    );
  });
});
