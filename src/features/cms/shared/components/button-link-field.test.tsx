import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ButtonLinkField } from './button-link-field';

describe('ButtonLinkField', () => {
  it('shows the matching known page selected, with no free-text URL box', () => {
    render(<ButtonLinkField id="button-url" slug="water" value="/faq" onChange={vi.fn()} />);

    expect(screen.getByText('FAQ')).toBeInTheDocument();
    expect(screen.queryByLabelText('Custom button link')).not.toBeInTheDocument();
  });

  it('reveals a free-text field for a URL that is not one of the known pages', () => {
    render(
      <ButtonLinkField id="button-url" slug="water" value="/legacy-page" onChange={vi.fn()} />,
    );

    expect(screen.getByLabelText('Custom button link')).toHaveValue('/legacy-page');
  });

  it('switches to the custom field when "Custom link…" is chosen, without touching the value yet', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ButtonLinkField id="button-url" slug="water" value="" onChange={onChange} />);

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'Custom link…' }));

    expect(await screen.findByLabelText('Custom button link')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('uses a different known-page list per brand', () => {
    render(
      <ButtonLinkField id="button-url" slug="wash" value="/how-it-works" onChange={vi.fn()} />,
    );

    expect(screen.getByText('How It Works')).toBeInTheDocument();
  });
});
