import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

function renderImpactStats(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="STATS"
      sectionKey="home-impact"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('WATER Home IMPACT_STATS (via StructuredContentEditor)', () => {
  it('dispatches the guided Impact Stats editor for WATER + HOME + IMPACT_STATS', () => {
    renderImpactStats('', () => {});

    expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
    expect(screen.getByLabelText('Coverage Text')).toBeInTheDocument();
    expect(screen.getByLabelText('Closing Text')).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH, even with the same sectionKey', () => {
    renderImpactStats('', () => {}, 'wash');

    expect(screen.queryByLabelText('Title Highlight')).not.toBeInTheDocument();
  });

  it('shows an empty state with no stats yet', () => {
    renderImpactStats('', () => {});

    expect(screen.getByText(/no stats yet/i)).toBeInTheDocument();
  });

  it('adding a Stat calls onChange with one blank {value, label, description} item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderImpactStats(JSON.stringify({ stats: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Stat' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).stats).toEqual([{ value: '', label: '', description: '' }]);
  });

  it('removing a stat works', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderImpactStats(
      JSON.stringify({
        stats: [
          { value: '100%', label: 'Positive Impact', description: 'On every install' },
          { value: '3,000+', label: 'Kiosks', description: 'Nationwide' },
        ],
      }),
      onChange,
    );

    const [firstRemove] = screen.getAllByRole('button', { name: 'Remove Stat' });
    await user.click(firstRemove);

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).stats).toHaveLength(1);
    expect(JSON.parse(lastCall).stats[0].label).toBe('Kiosks');
  });

  it('hydrates existing stats and text fields from stored contentJson', () => {
    renderImpactStats(
      JSON.stringify({
        title2: 'Sustainable Impact.',
        coverage: 'Available nationwide.',
        closing: 'Building a better future.',
        stats: [{ value: '100%', label: 'Positive Impact', description: 'On every install' }],
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('Sustainable Impact.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Available nationwide.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Building a better future.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('100%')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Positive Impact')).toBeInTheDocument();
  });

  it('migrates legacy titleHighlight/coverageText/closingText into title2/coverage/closing on load, and stops persisting the old keys on save (regression: previously silently deleted these values)', () => {
    const onChange = vi.fn();
    renderImpactStats(
      JSON.stringify({
        titleHighlight: 'Sustainable Impact.',
        coverageText: 'Available nationwide.',
        closingText: 'Building a better future.',
        stats: [],
      }),
      onChange,
    );

    expect(screen.getByDisplayValue('Sustainable Impact.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Available nationwide.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Building a better future.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Coverage Text'), {
      target: { value: 'New coverage.' },
    });

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.title2).toBe('Sustainable Impact.');
    expect(lastCall.coverage).toBe('New coverage.');
    expect(lastCall.closing).toBe('Building a better future.');
    expect(lastCall.titleHighlight).toBeUndefined();
    expect(lastCall.coverageText).toBeUndefined();
    expect(lastCall.closingText).toBeUndefined();
  });

  it('editing a field serializes into contentJson', () => {
    const onChange = vi.fn();
    renderImpactStats('', onChange);

    fireEvent.change(screen.getByLabelText('Title Highlight'), {
      target: { value: 'Sustainable Impact.' },
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).title2).toBe('Sustainable Impact.');
  });

  it('handles empty/null-like/malformed contentJson without crashing', () => {
    expect(() => renderImpactStats('', () => {})).not.toThrow();
    expect(() => renderImpactStats('{}', () => {})).not.toThrow();
    expect(() => renderImpactStats('not json', () => {})).not.toThrow();
  });

  it('preserves unrelated legacy contentJson keys', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderImpactStats(JSON.stringify({ stats: [], legacyField: 'keep me' }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Stat' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).legacyField).toBe('keep me');
  });

  it('does not add an icon field — icons stay frontend-owned', () => {
    renderImpactStats(
      JSON.stringify({ stats: [{ value: '1', label: '2', description: '3' }] }),
      () => {},
    );

    expect(screen.queryByLabelText(/icon/i)).not.toBeInTheDocument();
  });

  it('other WATER sections (HOW_IT_WORKS) remain unaffected', () => {
    render(
      <StructuredContentEditor
        sectionType="FEATURES"
        sectionKey="home-how-it-works"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByLabelText('Coverage Text')).not.toBeInTheDocument();
    expect(screen.getByText('Steps')).toBeInTheDocument();
  });
});
