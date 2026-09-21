import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from './structured-content-editor';

function renderContactInfo(value: string, onChange: (value: string) => void) {
  return render(
    <StructuredContentEditor
      sectionType="Contact"
      sectionKey="contact-info"
      slug="wash"
      value={value}
      onChange={onChange}
    />,
  );
}

describe('ContactInfoEditor (via StructuredContentEditor + sectionKey "contact-info")', () => {
  it('loads existing items[]', () => {
    renderContactInfo(
      JSON.stringify({
        items: [
          { icon: 'Phone', title: 'Call Us', value: '+855 12 345 678', description: 'Mon-Sat' },
        ],
      }),
      vi.fn(),
    );

    expect(screen.getByDisplayValue('Call Us')).toBeInTheDocument();
    expect(screen.getByDisplayValue('+855 12 345 678')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Mon-Sat')).toBeInTheDocument();
    expect(screen.getByText('Contact Item 1')).toBeInTheDocument();
  });

  it('the icon select shows only Phone/Mail/MapPin/Clock', async () => {
    const user = userEvent.setup();
    renderContactInfo(
      JSON.stringify({ items: [{ icon: 'Phone', title: 'A', value: 'B', description: 'C' }] }),
      vi.fn(),
    );

    await user.click(screen.getByLabelText('Icon'));
    const options = await screen.findAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual(['Phone', 'Mail', 'MapPin', 'Clock']);
  });

  it('editing the icon updates that item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactInfo(
      JSON.stringify({ items: [{ icon: 'Phone', title: 'A', value: 'B', description: 'C' }] }),
      onChange,
    );

    await user.click(screen.getByLabelText('Icon'));
    await user.click(await screen.findByRole('option', { name: 'Mail' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { items: [{ icon: 'Mail', title: 'A', value: 'B', description: 'C' }] },
        null,
        2,
      ),
    );
  });

  it('editing the title updates that item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactInfo(
      JSON.stringify({ items: [{ icon: 'Phone', title: '', value: 'B', description: 'C' }] }),
      onChange,
    );

    await user.type(screen.getByLabelText('Title'), 'X');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { items: [{ icon: 'Phone', title: 'X', value: 'B', description: 'C' }] },
        null,
        2,
      ),
    );
  });

  it('editing the value updates that item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactInfo(
      JSON.stringify({ items: [{ icon: 'Phone', title: 'A', value: '', description: 'C' }] }),
      onChange,
    );

    await user.type(screen.getByLabelText('Value'), 'X');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { items: [{ icon: 'Phone', title: 'A', value: 'X', description: 'C' }] },
        null,
        2,
      ),
    );
  });

  it('editing the description updates that item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactInfo(
      JSON.stringify({ items: [{ icon: 'Phone', title: 'A', value: 'B', description: '' }] }),
      onChange,
    );

    await user.type(screen.getByLabelText('Description'), 'X');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { items: [{ icon: 'Phone', title: 'A', value: 'B', description: 'X' }] },
        null,
        2,
      ),
    );
  });

  it('adding a Contact Item appends a blank entry with all 4 keys', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactInfo(JSON.stringify({ items: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Contact Item' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ items: [{ icon: '', title: '', value: '', description: '' }] }, null, 2),
    );
  });

  it('removing a Contact Item removes only that item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactInfo(
      JSON.stringify({
        items: [
          { icon: 'Phone', title: 'Keep', value: 'K', description: 'K' },
          { icon: 'Mail', title: 'Drop', value: 'D', description: 'D' },
        ],
      }),
      onChange,
    );

    const cards = screen.getAllByText(/Contact Item \d/);
    const secondCard = cards[1].closest('div')!;
    await user.click(within(secondCard).getByRole('button', { name: 'Remove Contact Item' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { items: [{ icon: 'Phone', title: 'Keep', value: 'K', description: 'K' }] },
        null,
        2,
      ),
    );
  });

  it('serialization always keeps all 4 fields per item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactInfo(JSON.stringify({ items: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Contact Item' }));

    const [[savedJson]] = onChange.mock.calls;
    const item = JSON.parse(savedJson).items[0];
    expect(Object.keys(item).sort()).toEqual(['description', 'icon', 'title', 'value']);
  });

  it('preserves an unsupported legacy icon value instead of overwriting it', () => {
    renderContactInfo(
      JSON.stringify({ items: [{ icon: 'Truck', title: 'A', value: 'B', description: 'C' }] }),
      vi.fn(),
    );

    expect(screen.getByText(/legacy value "truck"/i)).toBeInTheDocument();
    // The select shows no selection for an unsupported value rather than
    // silently coercing it to one of the four known icons.
    expect(
      screen.queryByText('Truck', { selector: '[data-slot="select-value"] *' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the legacy icon value in the saved output until explicitly replaced', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactInfo(
      JSON.stringify({ items: [{ icon: 'Truck', title: 'A', value: 'B', description: 'C' }] }),
      onChange,
    );

    await user.type(screen.getByLabelText('Title'), '!');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { items: [{ icon: 'Truck', title: 'A!', value: 'B', description: 'C' }] },
        null,
        2,
      ),
    );
  });

  it('preserves unrelated top-level contentJson keys', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactInfo(
      JSON.stringify({
        items: [{ icon: 'Phone', title: 'A', value: 'B', description: 'C' }],
        futureField: 'keep me',
      }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: '+ Add Contact Item' }));

    const [[savedJson]] = onChange.mock.calls;
    expect(JSON.parse(savedJson)).toEqual({
      futureField: 'keep me',
      items: [
        { icon: 'Phone', title: 'A', value: 'B', description: 'C' },
        { icon: '', title: '', value: '', description: '' },
      ],
    });
  });

  it('falls back to raw JSON for a shape that is not `{ items: [...] }`', () => {
    renderContactInfo(JSON.stringify({ details: [{ title: 'A' }] }), vi.fn());

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveValue(JSON.stringify({ details: [{ title: 'A' }] }));
    expect(screen.queryByRole('button', { name: /\+ Add/ })).not.toBeInTheDocument();
  });
});
