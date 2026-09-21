import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from './structured-content-editor';

function renderContactOffice(value: string, onChange: (value: string) => void) {
  return render(
    <StructuredContentEditor
      sectionType="Contact"
      sectionKey="contact-office"
      slug="wash"
      value={value}
      onChange={onChange}
    />,
  );
}

describe('ContactOfficeEditor (via StructuredContentEditor + sectionKey "contact-office")', () => {
  it('loads existing details[]', () => {
    renderContactOffice(
      JSON.stringify({
        details: [
          { icon: 'MapPin', title: 'Main Office', lines: ['123 Example St', 'Phnom Penh'] },
        ],
      }),
      vi.fn(),
    );

    expect(screen.getByDisplayValue('Main Office')).toBeInTheDocument();
    expect(screen.getByDisplayValue('123 Example St')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Phnom Penh')).toBeInTheDocument();
    expect(screen.getByText('Office Detail 1')).toBeInTheDocument();
  });

  it('icon select supports Phone/Mail/MapPin/Clock', async () => {
    const user = userEvent.setup();
    renderContactOffice(
      JSON.stringify({ details: [{ icon: 'MapPin', title: 'A', lines: ['B'] }] }),
      vi.fn(),
    );

    await user.click(screen.getByLabelText('Icon'));
    const options = await screen.findAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual(['Phone', 'Mail', 'MapPin', 'Clock']);
  });

  it('preserves an unsupported legacy icon value instead of overwriting it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactOffice(
      JSON.stringify({ details: [{ icon: 'Truck', title: 'A', lines: ['B'] }] }),
      onChange,
    );

    expect(screen.getByText(/legacy value "truck"/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText('Title'), '!');
    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { details: [{ icon: 'Truck', title: 'A!', lines: ['B'] }], mapQuery: '' },
        null,
        2,
      ),
    );
  });

  it('editing the title updates that detail', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactOffice(
      JSON.stringify({ details: [{ icon: 'MapPin', title: '', lines: ['B'] }] }),
      onChange,
    );

    await user.type(screen.getByLabelText('Title'), 'X');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { details: [{ icon: 'MapPin', title: 'X', lines: ['B'] }], mapQuery: '' },
        null,
        2,
      ),
    );
  });

  it('adding a line appends a blank entry to that detail only', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactOffice(
      JSON.stringify({ details: [{ icon: 'MapPin', title: 'A', lines: ['Existing'] }] }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: '+ Add Line' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { details: [{ icon: 'MapPin', title: 'A', lines: ['Existing', ''] }], mapQuery: '' },
        null,
        2,
      ),
    );
  });

  it('editing a line updates that line', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactOffice(
      JSON.stringify({ details: [{ icon: 'MapPin', title: 'A', lines: [''] }] }),
      onChange,
    );

    await user.type(screen.getByLabelText('Line 1'), 'X');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { details: [{ icon: 'MapPin', title: 'A', lines: ['X'] }], mapQuery: '' },
        null,
        2,
      ),
    );
  });

  it('removing a line removes only that line', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactOffice(
      JSON.stringify({ details: [{ icon: 'MapPin', title: 'A', lines: ['Keep', 'Drop'] }] }),
      onChange,
    );

    const removeButtons = screen.getAllByRole('button', { name: 'Remove' });
    await user.click(removeButtons[1]);

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { details: [{ icon: 'MapPin', title: 'A', lines: ['Keep'] }], mapQuery: '' },
        null,
        2,
      ),
    );
  });

  it('adding an Office Detail appends a blank detail', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactOffice(
      JSON.stringify({ details: [{ icon: 'MapPin', title: 'A', lines: ['B'] }] }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: '+ Add Office Detail' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        {
          details: [
            { icon: 'MapPin', title: 'A', lines: ['B'] },
            { icon: '', title: '', lines: [] },
          ],
          mapQuery: '',
        },
        null,
        2,
      ),
    );
  });

  it('removing an Office Detail removes only that detail', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactOffice(
      JSON.stringify({
        details: [
          { icon: 'MapPin', title: 'Keep', lines: ['K'] },
          { icon: 'Clock', title: 'Drop', lines: ['D'] },
        ],
      }),
      onChange,
    );

    const cards = screen.getAllByText(/Office Detail \d/);
    const secondCard = cards[1].closest('div')!;
    await user.click(within(secondCard).getByRole('button', { name: 'Remove Office Detail' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        { details: [{ icon: 'MapPin', title: 'Keep', lines: ['K'] }], mapQuery: '' },
        null,
        2,
      ),
    );
  });

  it('mapQuery loads and edits correctly', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactOffice(JSON.stringify({ details: [], mapQuery: 'Old Query' }), onChange);

    expect(screen.getByDisplayValue('Old Query')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Map Query'), '!');

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ details: [], mapQuery: 'Old Query!' }, null, 2),
    );
  });

  it('serialization keeps details[] with nested lines:string[] and a mapQuery string', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactOffice(JSON.stringify({ details: [], mapQuery: '' }), onChange);

    await user.type(screen.getByLabelText('Map Query'), 'SAAT Wash Phnom Penh');

    const [[savedJson]] = onChange.mock.calls.slice(-1);
    const parsed = JSON.parse(savedJson);
    expect(Array.isArray(parsed.details)).toBe(true);
    expect(typeof parsed.mapQuery).toBe('string');
  });

  it('preserves unrelated top-level contentJson keys', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderContactOffice(
      JSON.stringify({
        details: [{ icon: 'MapPin', title: 'A', lines: ['B'] }],
        mapQuery: 'Q',
        futureField: 'keep me',
      }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: '+ Add Office Detail' }));

    const [[savedJson]] = onChange.mock.calls;
    expect(JSON.parse(savedJson)).toEqual({
      futureField: 'keep me',
      details: [
        { icon: 'MapPin', title: 'A', lines: ['B'] },
        { icon: '', title: '', lines: [] },
      ],
      mapQuery: 'Q',
    });
  });

  it('falls back to raw JSON for a shape that is not `{ details: [...] }`', () => {
    renderContactOffice(JSON.stringify({ items: [{ title: 'A' }] }), vi.fn());

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveValue(JSON.stringify({ items: [{ title: 'A' }] }));
    expect(screen.queryByRole('button', { name: /\+ Add/ })).not.toBeInTheDocument();
  });
});
