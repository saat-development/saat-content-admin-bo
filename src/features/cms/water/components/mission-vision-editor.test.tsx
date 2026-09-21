import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

function renderMissionVision(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="CUSTOM"
      sectionKey="ABOUT_MISSION_VISION"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('WATER About MISSION_VISION (via StructuredContentEditor)', () => {
  it('dispatches the guided Mission & Vision editor for WATER + About + ABOUT_MISSION_VISION', () => {
    renderMissionVision('', () => {});

    expect(screen.getByLabelText('Mission')).toBeInTheDocument();
    expect(screen.getByLabelText('Vision')).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH, even with the same sectionKey', () => {
    renderMissionVision('', () => {}, 'wash');

    expect(screen.queryByLabelText('Mission')).not.toBeInTheDocument();
  });

  it('always renders exactly the 2 fixed fields — no add/remove controls', () => {
    renderMissionVision('', () => {});

    expect(screen.queryByRole('button', { name: /add/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /remove/i })).not.toBeInTheDocument();
  });

  it('hydrates mission and vision text from stored contentJson', () => {
    renderMissionVision(
      JSON.stringify({
        mission: 'To eliminate water insecurity in Cambodia.',
        vision: 'A Cambodia where every household has clean water.',
      }),
      () => {},
    );

    expect(
      screen.getByDisplayValue('To eliminate water insecurity in Cambodia.'),
    ).toBeInTheDocument();
    expect(
      screen.getByDisplayValue('A Cambodia where every household has clean water.'),
    ).toBeInTheDocument();
  });

  it('editing Mission serializes into contentJson without touching Vision', () => {
    const onChange = vi.fn();
    renderMissionVision(JSON.stringify({ mission: '', vision: 'Existing vision.' }), onChange);

    fireEvent.change(screen.getByLabelText('Mission'), {
      target: { value: 'New mission text.' },
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const parsed = JSON.parse(lastCall);
    expect(parsed.mission).toBe('New mission text.');
    expect(parsed.vision).toBe('Existing vision.');
  });

  it('editing Vision serializes into contentJson without touching Mission', () => {
    const onChange = vi.fn();
    renderMissionVision(JSON.stringify({ mission: 'Existing mission.', vision: '' }), onChange);

    fireEvent.change(screen.getByLabelText('Vision'), {
      target: { value: 'New vision text.' },
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const parsed = JSON.parse(lastCall);
    expect(parsed.mission).toBe('Existing mission.');
    expect(parsed.vision).toBe('New vision text.');
  });

  it('preserves unrelated legacy contentJson keys', () => {
    const onChange = vi.fn();
    renderMissionVision(
      JSON.stringify({ mission: '', vision: '', legacyField: 'keep me' }),
      onChange,
    );

    fireEvent.change(screen.getByLabelText('Mission'), { target: { value: 'M' } });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).legacyField).toBe('keep me');
  });

  it('handles empty/null-like/malformed contentJson without crashing', () => {
    expect(() => renderMissionVision('', () => {})).not.toThrow();
    expect(() => renderMissionVision('{}', () => {})).not.toThrow();
    expect(() => renderMissionVision('not json', () => {})).not.toThrow();
  });

  it('clears the stored value once both fields are emptied', () => {
    const onChange = vi.fn();
    renderMissionVision(JSON.stringify({ mission: 'M', vision: '' }), onChange);

    fireEvent.change(screen.getByLabelText('Mission'), { target: { value: '' } });

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('other WATER sections (ABOUT_CORE_VALUE) remain unaffected', () => {
    render(
      <StructuredContentEditor
        sectionType="CARDS"
        sectionKey="ABOUT_CORE_VALUE"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByLabelText('Mission')).not.toBeInTheDocument();
  });
});
