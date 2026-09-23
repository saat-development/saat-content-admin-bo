import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { countIncompleteStandardCardItems } from './standard-cards-editor';
import { StructuredContentEditor } from './structured-content-editor';

describe('countIncompleteStandardCardItems', () => {
  it('counts items with a blank title', () => {
    expect(
      countIncompleteStandardCardItems(
        JSON.stringify({ items: [{ title: '', description: 'X' }] }),
        'items',
      ),
    ).toBe(1);
  });

  it('counts items with a blank description', () => {
    expect(
      countIncompleteStandardCardItems(
        JSON.stringify({ items: [{ title: 'X', description: '' }] }),
        'items',
      ),
    ).toBe(1);
  });

  it('treats whitespace-only title/description as blank', () => {
    expect(
      countIncompleteStandardCardItems(
        JSON.stringify({ items: [{ title: '   ', description: '\t\n' }] }),
        'items',
      ),
    ).toBe(1);
  });

  it('does not count a complete item', () => {
    expect(
      countIncompleteStandardCardItems(
        JSON.stringify({ items: [{ title: 'X', description: 'Y' }] }),
        'items',
      ),
    ).toBe(0);
  });

  it('works against the "features" jsonKey too', () => {
    expect(
      countIncompleteStandardCardItems(
        JSON.stringify({ features: [{ title: '', description: '' }] }),
        'features',
      ),
    ).toBe(1);
  });
});

function renderFor(sectionKey: string, value: string, onChange: (value: string) => void) {
  return render(
    <StructuredContentEditor
      sectionType="Cards"
      sectionKey={sectionKey}
      slug="wash"
      value={value}
      onChange={onChange}
    />,
  );
}

describe('StandardCardsEditor (via StructuredContentEditor + sectionKey)', () => {
  it('loads existing items for home-benefits', () => {
    renderFor(
      'home-benefits',
      JSON.stringify({ items: [{ title: 'Save Water', description: 'Cuts usage by 30%' }] }),
      vi.fn(),
    );

    expect(screen.getByDisplayValue('Save Water')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Cuts usage by 30%')).toBeInTheDocument();
    expect(screen.getByText('Benefit 1')).toBeInTheDocument();
  });

  it('adding a Benefit appends a blank item under `items`', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFor('home-benefits', JSON.stringify({ items: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ items: [{ title: '', description: '' }] }, null, 2),
    );
  });

  it('editing a title/description updates the item in place', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFor(
      'home-benefits',
      JSON.stringify({ items: [{ title: '', description: '' }] }),
      onChange,
    );

    await user.type(screen.getByLabelText('Title'), 'X');
    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ items: [{ title: 'X', description: '' }] }, null, 2),
    );

    await user.type(screen.getByLabelText('Description'), 'Y');
    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ items: [{ title: '', description: 'Y' }] }, null, 2),
    );
  });

  it('removing a Benefit removes only that item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFor(
      'home-benefits',
      JSON.stringify({
        items: [
          { title: 'Keep', description: '' },
          { title: 'Drop', description: '' },
        ],
      }),
      onChange,
    );

    const cards = screen.getAllByText(/Benefit \d/);
    const secondCard = cards[1].closest('div')!;
    await user.click(within(secondCard).getByRole('button', { name: 'Remove Benefit' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ items: [{ title: 'Keep', description: '' }] }, null, 2),
    );
  });

  it('uses Service labels for home-services', () => {
    renderFor('home-services', JSON.stringify({ items: [] }), vi.fn());
    expect(screen.getByRole('button', { name: '+ Add Service' })).toBeInTheDocument();
  });

  it('uses Step labels for home-how-it-works', () => {
    renderFor('home-how-it-works', JSON.stringify({ items: [] }), vi.fn());
    expect(screen.getByRole('button', { name: '+ Add Step' })).toBeInTheDocument();
  });

  it('uses Highlight labels for about-hero', () => {
    renderFor('about-hero', JSON.stringify({ items: [] }), vi.fn());
    expect(screen.getByRole('button', { name: '+ Add Highlight' })).toBeInTheDocument();
  });

  it('about-why-choose and about-eco share the same reusable editor with their own labels', () => {
    const { unmount } = renderFor('about-why-choose', JSON.stringify({ items: [] }), vi.fn());
    expect(screen.getByRole('button', { name: '+ Add Reason' })).toBeInTheDocument();
    unmount();

    renderFor('about-eco', JSON.stringify({ items: [] }), vi.fn());
    expect(screen.getByRole('button', { name: '+ Add Eco Item' })).toBeInTheDocument();
  });

  it('saved output always keys items under "items"', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFor('about-eco', JSON.stringify({ items: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Eco Item' }));

    const [[savedJson]] = onChange.mock.calls;
    expect(JSON.parse(savedJson)).toHaveProperty('items');
    expect(JSON.parse(savedJson)).not.toHaveProperty('features');
  });

  it('preserves unknown contentJson properties unrelated to items', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFor(
      'home-benefits',
      JSON.stringify({ items: [{ title: 'A', description: '' }], futureField: 'keep this' }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: '+ Add Benefit' }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify(
        {
          futureField: 'keep this',
          items: [
            { title: 'A', description: '' },
            { title: '', description: '' },
          ],
        },
        null,
        2,
      ),
    );
  });

  describe('home-about (jsonKey: "features")', () => {
    it('loads existing features[]', () => {
      renderFor(
        'home-about',
        JSON.stringify({ features: [{ title: 'Reliable', description: 'Always on' }] }),
        vi.fn(),
      );

      expect(screen.getByDisplayValue('Reliable')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Always on')).toBeInTheDocument();
      expect(screen.getByText('Feature 1')).toBeInTheDocument();
    });

    it('adding a Feature appends a blank item under `features`, not `items`', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderFor(
        'home-about',
        JSON.stringify({ features: [{ title: 'A', description: 'B' }] }),
        onChange,
      );

      await user.click(screen.getByRole('button', { name: '+ Add Feature' }));

      const [[savedJson]] = onChange.mock.calls;
      const parsed = JSON.parse(savedJson);
      expect(parsed).toHaveProperty('features');
      expect(parsed).not.toHaveProperty('items');
      expect(parsed.features).toEqual([
        { title: 'A', description: 'B' },
        { title: '', description: '' },
      ]);
    });

    it('editing title/description updates the feature in place', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderFor(
        'home-about',
        JSON.stringify({ features: [{ title: '', description: '' }] }),
        onChange,
      );

      await user.type(screen.getByLabelText('Title'), 'X');
      expect(onChange).toHaveBeenCalledWith(
        JSON.stringify({ features: [{ title: 'X', description: '' }] }, null, 2),
      );
    });

    it('removing a Feature removes only that feature', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderFor(
        'home-about',
        JSON.stringify({
          features: [
            { title: 'Keep', description: '' },
            { title: 'Drop', description: '' },
          ],
        }),
        onChange,
      );

      const cards = screen.getAllByText(/Feature \d/);
      const secondCard = cards[1].closest('div')!;
      await user.click(within(secondCard).getByRole('button', { name: 'Remove Feature' }));

      expect(onChange).toHaveBeenCalledWith(
        JSON.stringify({ features: [{ title: 'Keep', description: '' }] }, null, 2),
      );
    });

    it('warns when fewer than 2 features are saved, matching saatwash-fe’s fallback guard', () => {
      renderFor(
        'home-about',
        JSON.stringify({ features: [{ title: 'Only one', description: '' }] }),
        vi.fn(),
      );

      expect(screen.getByText(/add at least 2 features/i)).toBeInTheDocument();
    });

    it('does not warn once 2 or more features are saved', () => {
      renderFor(
        'home-about',
        JSON.stringify({
          features: [
            { title: 'A', description: '' },
            { title: 'B', description: '' },
          ],
        }),
        vi.fn(),
      );

      expect(screen.queryByText(/add at least 2 features/i)).not.toBeInTheDocument();
    });

    it('preserves unrelated contentJson keys when editing features', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderFor(
        'home-about',
        JSON.stringify({
          features: [
            { title: 'A', description: '' },
            { title: 'B', description: '' },
          ],
          futureField: 'keep me',
        }),
        onChange,
      );

      await user.click(screen.getByRole('button', { name: '+ Add Feature' }));

      const [[savedJson]] = onChange.mock.calls;
      expect(JSON.parse(savedJson)).toEqual({
        futureField: 'keep me',
        features: [
          { title: 'A', description: '' },
          { title: 'B', description: '' },
          { title: '', description: '' },
        ],
      });
    });
  });

  describe('ABOUT_CORE_VALUE (Water, showLetterField) — letter is optional and scoped to this section', () => {
    function renderWaterFor(sectionKey: string, value: string, onChange: (value: string) => void) {
      return render(
        <StructuredContentEditor
          sectionType="Cards"
          sectionKey={sectionKey}
          slug="water"
          value={value}
          onChange={onChange}
        />,
      );
    }

    it('renders a Letter field for ABOUT_CORE_VALUE', () => {
      renderWaterFor(
        'about-core-value',
        JSON.stringify({ items: [{ title: '', description: '' }] }),
        vi.fn(),
      );

      expect(screen.getByLabelText('Letter')).toBeInTheDocument();
    });

    it('does not render a Letter field for ABOUT_SOLUTION (same editor, different section)', () => {
      renderWaterFor(
        'about-solution',
        JSON.stringify({ items: [{ title: '', description: '' }] }),
        vi.fn(),
      );

      expect(screen.queryByLabelText('Letter')).not.toBeInTheDocument();
    });

    it('does not render a Letter field for WASH home-benefits (same shared editor, other project)', () => {
      renderFor(
        'home-benefits',
        JSON.stringify({ items: [{ title: '', description: '' }] }),
        vi.fn(),
      );

      expect(screen.queryByLabelText('Letter')).not.toBeInTheDocument();
    });

    it('hydrates an existing letter value', () => {
      renderWaterFor(
        'about-core-value',
        JSON.stringify({ items: [{ letter: 'S', title: 'Smart', description: 'Innovation' }] }),
        vi.fn(),
      );

      expect(screen.getByDisplayValue('S')).toBeInTheDocument();
    });

    it('editing the letter updates only that field', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderWaterFor(
        'about-core-value',
        JSON.stringify({ items: [{ letter: '', title: 'X', description: 'Y' }] }),
        onChange,
      );

      await user.type(screen.getByLabelText('Letter'), 'A');

      const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
      expect(JSON.parse(lastCall)).toEqual({
        items: [{ title: 'X', description: 'Y', letter: 'A' }],
      });
    });

    it('a new Core Value card starts with a blank letter key', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderWaterFor('about-core-value', JSON.stringify({ items: [] }), onChange);

      await user.click(screen.getByRole('button', { name: '+ Add Value' }));

      expect(onChange).toHaveBeenCalledWith(
        JSON.stringify({ items: [{ title: '', description: '', letter: '' }] }, null, 2),
      );
    });

    it('leaving letter unset does not add a letter key for other sections (Solution)', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderWaterFor('about-solution', JSON.stringify({ items: [] }), onChange);

      await user.click(screen.getByRole('button', { name: '+ Add Solution' }));

      const [[savedJson]] = onChange.mock.calls;
      expect(JSON.parse(savedJson).items[0]).not.toHaveProperty('letter');
    });
  });

  it('does not use jsonKey "items" for home-about even though sectionType is Cards for both', () => {
    renderFor(
      'home-about',
      JSON.stringify({ features: [{ title: 'A', description: 'B' }] }),
      vi.fn(),
    );

    // home-about is now a recognized standard-cards section (jsonKey: "features"),
    // so it gets the guided editor — but keyed on `features`, never `items`.
    expect(screen.getByDisplayValue('A')).toBeInTheDocument();
    expect(screen.queryByText(/isn't in the guided editor's format/i)).not.toBeInTheDocument();
  });
});
