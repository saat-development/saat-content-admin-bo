import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';
import { isWhoWeAreIncomplete } from './who-we-are-editor';

function renderWhoWeAre(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="ABOUT"
      sectionKey="about-who-we-are"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('WhoWeAreEditor (via StructuredContentEditor + WATER "about-who-we-are")', () => {
  it('dispatches the guided editor for WATER + ABOUT_WHO_WE_ARE', () => {
    renderWhoWeAre(JSON.stringify({ descriptions: ['A', 'B'] }), () => {});

    expect(screen.getByLabelText('Description (paragraph 2)')).toBeInTheDocument();
    expect(screen.getByLabelText('Description (paragraph 3)')).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH, even with the same sectionKey', () => {
    renderWhoWeAre(JSON.stringify({ descriptions: ['A'] }), () => {}, 'wash');

    expect(screen.queryByLabelText('Description (paragraph 2)')).not.toBeInTheDocument();
  });

  it('shows an empty state with no cards yet', () => {
    renderWhoWeAre('', () => {});

    expect(screen.getByText(/no cards yet/i)).toBeInTheDocument();
  });

  it('shows no description fields when descriptions is empty, and adding one appends a blank entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWhoWeAre(JSON.stringify({ descriptions: [] }), onChange);

    expect(screen.queryByLabelText(/^Description \(paragraph/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ Add Description' }));

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.descriptions).toEqual(['']);
  });

  it('adding a Card appends a blank {icon, title, description} entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWhoWeAre(JSON.stringify({ cards: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Card' }));

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.cards).toEqual([{ icon: '', title: '', description: '' }]);
  });

  it('hides "+ Add Card" once 3 cards exist, and does not allow a 4th (regression: Codex finding — editor allowed a 4th card despite the fixed 3-card contract)', async () => {
    const onChange = vi.fn();
    renderWhoWeAre(
      JSON.stringify({
        cards: [
          { icon: 'Building2', title: 'T1', description: 'D1' },
          { icon: 'Lightbulb', title: 'T2', description: 'D2' },
          { icon: 'Users', title: 'T3', description: 'D3' },
        ],
      }),
      onChange,
    );

    expect(screen.queryByRole('button', { name: '+ Add Card' })).not.toBeInTheDocument();
    expect(screen.getAllByText(/^Card \d$/)).toHaveLength(3);
  });

  it('the icon select offers the known card icons, including WhoWeAre.tsx’s Building2/Lightbulb/Users', async () => {
    const user = userEvent.setup();
    renderWhoWeAre(JSON.stringify({ cards: [{ icon: '', title: '', description: '' }] }), vi.fn());

    await user.click(screen.getByLabelText('Icon'));
    const options = await screen.findAllByRole('option');
    const names = options.map((o) => o.textContent);
    expect(names).toEqual(expect.arrayContaining(['Building2', 'Lightbulb', 'Users']));
  });

  it('editing a card title/description/icon updates that card only', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWhoWeAre(
      JSON.stringify({
        cards: [
          { icon: '', title: '', description: '' },
          { icon: 'Users', title: 'Keep', description: 'Keep' },
        ],
      }),
      onChange,
    );

    await user.click(screen.getAllByLabelText('Icon')[0]);
    await user.click(await screen.findByRole('option', { name: 'Building2' }));

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.cards[0].icon).toBe('Building2');
    expect(lastCall.cards[1]).toEqual({ icon: 'Users', title: 'Keep', description: 'Keep' });
  });

  it('removing a Card removes only that card', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWhoWeAre(
      JSON.stringify({
        cards: [
          { icon: 'Users', title: 'Keep', description: '' },
          { icon: 'Award', title: 'Drop', description: '' },
        ],
      }),
      onChange,
    );

    const removeButtons = screen.getAllByRole('button', { name: 'Remove Card' });
    await user.click(removeButtons[1]);

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.cards).toEqual([{ icon: 'Users', title: 'Keep', description: '' }]);
  });

  it('removing a Description removes only that entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWhoWeAre(JSON.stringify({ descriptions: ['Keep', 'Drop', 'Also keep'] }), onChange);

    const removeButtons = screen.getAllByRole('button', { name: 'Remove Description' });
    await user.click(removeButtons[1]);

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.descriptions).toEqual(['Keep', 'Also keep']);
  });

  it('supports more than 2 descriptions (unbounded list)', () => {
    renderWhoWeAre(JSON.stringify({ descriptions: ['P2', 'P3', 'P4', 'P5'] }), () => {});

    expect(screen.getByLabelText('Description (paragraph 2)')).toBeInTheDocument();
    expect(screen.getByLabelText('Description (paragraph 5)')).toBeInTheDocument();
  });

  it('hydrates descriptions and cards from stored contentJson', () => {
    renderWhoWeAre(
      JSON.stringify({
        descriptions: ['Second paragraph.', 'Third paragraph.'],
        cards: [{ icon: 'Users', title: 'Opportunities', description: 'X' }],
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('Second paragraph.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Third paragraph.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Opportunities')).toBeInTheDocument();
  });

  it('migrates legacy description2/description3 into descriptions[] on load, and stops persisting the old keys on save (regression: previously silently deleted these paragraphs)', () => {
    const onChange = vi.fn();
    renderWhoWeAre(
      JSON.stringify({
        description2: 'Second paragraph.',
        description3: 'Third paragraph.',
        cards: [],
      }),
      onChange,
    );

    expect(screen.getByDisplayValue('Second paragraph.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Third paragraph.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Description (paragraph 2)'), {
      target: { value: 'Updated second.' },
    });

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.descriptions).toEqual(['Updated second.', 'Third paragraph.']);
    expect(lastCall.description2).toBeUndefined();
    expect(lastCall.description3).toBeUndefined();
  });

  it('editing one description does not touch the others or cards', () => {
    const onChange = vi.fn();
    renderWhoWeAre(JSON.stringify({ descriptions: ['', 'Keep 3'], cards: [] }), onChange);

    fireEvent.change(screen.getByLabelText('Description (paragraph 2)'), {
      target: { value: 'New 2' },
    });

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.descriptions).toEqual(['New 2', 'Keep 3']);
  });

  it('preserves an unsupported legacy icon value instead of overwriting it', () => {
    renderWhoWeAre(
      JSON.stringify({ cards: [{ icon: 'Truck', title: 'A', description: 'B' }] }),
      vi.fn(),
    );

    expect(screen.getByText(/legacy value "truck"/i)).toBeInTheDocument();
  });

  it('handles empty/null-like/malformed contentJson without crashing', () => {
    expect(() => renderWhoWeAre('', () => {})).not.toThrow();
    expect(() => renderWhoWeAre('{}', () => {})).not.toThrow();
    expect(() => renderWhoWeAre('not json', () => {})).not.toThrow();
  });

  it('preserves unrelated legacy contentJson keys', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWhoWeAre(JSON.stringify({ cards: [], legacyField: 'keep me' }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Card' }));

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.legacyField).toBe('keep me');
  });

  it('other WATER sections (ABOUT_MISSION_VISION) remain unaffected', () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="about-mission-vision"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByLabelText(/^Description \(paragraph/)).not.toBeInTheDocument();
  });
});

describe('isWhoWeAreIncomplete', () => {
  it('is complete (false) when totally blank — a section not yet authored is not "incomplete"', () => {
    expect(isWhoWeAreIncomplete('')).toBe(false);
  });

  it('is incomplete once anything is set but descriptions or 3 full cards are missing', () => {
    expect(isWhoWeAreIncomplete(JSON.stringify({ descriptions: ['X'] }))).toBe(true);
  });

  it('is incomplete when descriptions is empty but other fields are set', () => {
    expect(
      isWhoWeAreIncomplete(
        JSON.stringify({
          descriptions: [],
          cards: [{ icon: 'Users', title: 'T', description: 'D' }],
        }),
      ),
    ).toBe(true);
  });

  it('is incomplete when a descriptions entry is blank', () => {
    expect(
      isWhoWeAreIncomplete(
        JSON.stringify({
          descriptions: ['A', ''],
          cards: [
            { icon: 'Building2', title: 'T1', description: 'D1' },
            { icon: 'Lightbulb', title: 'T2', description: 'D2' },
            { icon: 'Users', title: 'T3', description: 'D3' },
          ],
        }),
      ),
    ).toBe(true);
  });

  it('is incomplete with fewer than 3 cards', () => {
    expect(
      isWhoWeAreIncomplete(
        JSON.stringify({
          descriptions: ['A', 'B'],
          cards: [
            { icon: 'Users', title: 'T', description: 'D' },
            { icon: 'Users', title: 'T', description: 'D' },
          ],
        }),
      ),
    ).toBe(true);
  });

  it('is complete with descriptions and exactly 3 complete cards', () => {
    expect(
      isWhoWeAreIncomplete(
        JSON.stringify({
          descriptions: ['A', 'B'],
          cards: [
            { icon: 'Building2', title: 'T1', description: 'D1' },
            { icon: 'Lightbulb', title: 'T2', description: 'D2' },
            { icon: 'Users', title: 'T3', description: 'D3' },
          ],
        }),
      ),
    ).toBe(false);
  });

  it('is complete with more than 2 descriptions and 3 complete cards', () => {
    expect(
      isWhoWeAreIncomplete(
        JSON.stringify({
          descriptions: ['A', 'B', 'C', 'D'],
          cards: [
            { icon: 'Building2', title: 'T1', description: 'D1' },
            { icon: 'Lightbulb', title: 'T2', description: 'D2' },
            { icon: 'Users', title: 'T3', description: 'D3' },
          ],
        }),
      ),
    ).toBe(false);
  });

  it('is incomplete with more than 3 complete cards (regression: Codex finding — validation only rejected fewer than 3, permitting a 4th)', () => {
    expect(
      isWhoWeAreIncomplete(
        JSON.stringify({
          descriptions: ['A', 'B'],
          cards: [
            { icon: 'Building2', title: 'T1', description: 'D1' },
            { icon: 'Lightbulb', title: 'T2', description: 'D2' },
            { icon: 'Users', title: 'T3', description: 'D3' },
            { icon: 'Award', title: 'T4', description: 'D4' },
          ],
        }),
      ),
    ).toBe(true);
  });

  it('is incomplete when a card is only partially filled', () => {
    expect(
      isWhoWeAreIncomplete(
        JSON.stringify({
          descriptions: ['A', 'B'],
          cards: [
            { icon: 'Building2', title: 'T1', description: 'D1' },
            { icon: 'Lightbulb', title: '', description: 'D2' },
            { icon: 'Users', title: 'T3', description: 'D3' },
          ],
        }),
      ),
    ).toBe(true);
  });
});
