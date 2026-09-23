import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { isContactOfficeAddressAndDirectionsIncomplete } from './contact-office-editor';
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

function renderWaterContactLocation(value: string, onChange: (value: string) => void) {
  return render(
    <StructuredContentEditor
      sectionType="CONTACT"
      sectionKey="contact-location"
      slug="water"
      value={value}
      onChange={onChange}
    />,
  );
}

describe('ContactOfficeEditor — Water CONTACT_LOCATION adds address + directions fields', () => {
  it('renders Address Line 1/2 and Get Directions URL for Water', () => {
    renderWaterContactLocation(JSON.stringify({ details: [], mapQuery: 'Q' }), vi.fn());

    expect(screen.getByLabelText('Address Line 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Address Line 2')).toBeInTheDocument();
    expect(screen.getByLabelText('Get Directions URL')).toBeInTheDocument();
  });

  it('does NOT render the new fields for WASH (same shared editor)', () => {
    renderContactOffice(JSON.stringify({ details: [], mapQuery: 'Q' }), vi.fn());

    expect(screen.queryByLabelText('Address Line 1')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Get Directions URL')).not.toBeInTheDocument();
  });

  it('editing the new fields serializes them alongside details/mapQuery', () => {
    const onChange = vi.fn();
    renderWaterContactLocation(JSON.stringify({ details: [], mapQuery: 'Q' }), onChange);

    fireEvent.change(screen.getByLabelText('Address Line 1'), {
      target: { value: 'SAAT R&D Center' },
    });
    let lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.addressLine1).toBe('SAAT R&D Center');

    fireEvent.change(screen.getByLabelText('Address Line 2'), {
      target: { value: 'Phnom Penh, Cambodia' },
    });
    lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.addressLine2).toBe('Phnom Penh, Cambodia');

    fireEvent.change(screen.getByLabelText('Get Directions URL'), {
      target: { value: 'https://maps.app.goo.gl/xyz' },
    });
    lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.directionsUrl).toBe('https://maps.app.goo.gl/xyz');
    expect(lastCall.mapQuery).toBe('Q');
  });

  it('does not add blank directionsUrl/addressLine keys to an existing WASH-shaped save', () => {
    const onChange = vi.fn();
    renderContactOffice(JSON.stringify({ details: [], mapQuery: 'Q' }), onChange);

    fireEvent.change(screen.getByLabelText('Map Query'), { target: { value: 'Q2' } });

    const saved = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(saved).toEqual({ details: [], mapQuery: 'Q2' });
    expect(saved).not.toHaveProperty('directionsUrl');
    expect(saved).not.toHaveProperty('addressLine1');
    expect(saved).not.toHaveProperty('addressLine2');
  });
});

describe('isContactOfficeAddressAndDirectionsIncomplete', () => {
  it('is incomplete when any of the three fields is missing', () => {
    expect(
      isContactOfficeAddressAndDirectionsIncomplete(
        JSON.stringify({ addressLine1: 'A', addressLine2: 'B' }),
      ),
    ).toBe(true);
  });

  it('is complete once all three fields are filled', () => {
    expect(
      isContactOfficeAddressAndDirectionsIncomplete(
        JSON.stringify({ addressLine1: 'A', addressLine2: 'B', directionsUrl: 'C' }),
      ),
    ).toBe(false);
  });

  it('is incomplete when totally blank', () => {
    expect(isContactOfficeAddressAndDirectionsIncomplete('')).toBe(true);
  });
});
