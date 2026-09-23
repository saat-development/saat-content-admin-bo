import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';
import { isMissionVisionIncomplete } from './mission-vision-editor';

function renderMissionVision(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="CUSTOM"
      sectionKey="about-mission-vision"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('WATER About MISSION_VISION (via StructuredContentEditor)', () => {
  it('dispatches the guided Mission & Vision editor for WATER + About + ABOUT_MISSION_VISION', () => {
    renderMissionVision('', () => {});

    expect(screen.getByLabelText('Mission Body')).toBeInTheDocument();
    expect(screen.getByLabelText('Vision Body')).toBeInTheDocument();
  });

  it('renders a title and label field for each side, alongside the body text', () => {
    renderMissionVision('', () => {});

    expect(screen.getByLabelText('Mission Label')).toBeInTheDocument();
    expect(screen.getByLabelText('Mission Title')).toBeInTheDocument();
    expect(screen.getByLabelText('Vision Label')).toBeInTheDocument();
    expect(screen.getByLabelText('Vision Title')).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH, even with the same sectionKey', () => {
    renderMissionVision('', () => {}, 'wash');

    expect(screen.queryByLabelText('Mission Body')).not.toBeInTheDocument();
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

    fireEvent.change(screen.getByLabelText('Mission Body'), {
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

    fireEvent.change(screen.getByLabelText('Vision Body'), {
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

    fireEvent.change(screen.getByLabelText('Mission Body'), { target: { value: 'M' } });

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

    fireEvent.change(screen.getByLabelText('Mission Body'), { target: { value: '' } });

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('other WATER sections (ABOUT_CORE_VALUE) remain unaffected', () => {
    render(
      <StructuredContentEditor
        sectionType="CARDS"
        sectionKey="about-core-value"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByLabelText('Mission Body')).not.toBeInTheDocument();
  });

  it('hydrates title and label fields from stored contentJson', () => {
    renderMissionVision(
      JSON.stringify({
        missionLabel: 'MISSION',
        missionTitle: 'Eliminating Water Insecurity',
        visionLabel: 'VISION',
        visionTitle: 'Clean Water For Every Household',
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('MISSION')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Eliminating Water Insecurity')).toBeInTheDocument();
    expect(screen.getByDisplayValue('VISION')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Clean Water For Every Household')).toBeInTheDocument();
  });

  it('editing Mission Title serializes without touching other fields', () => {
    const onChange = vi.fn();
    renderMissionVision(JSON.stringify({ mission: 'Body text.', visionLabel: 'VISION' }), onChange);

    fireEvent.change(screen.getByLabelText('Mission Title'), {
      target: { value: 'New Mission Title' },
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    const parsed = JSON.parse(lastCall);
    expect(parsed.missionTitle).toBe('New Mission Title');
    expect(parsed.mission).toBe('Body text.');
    expect(parsed.visionLabel).toBe('VISION');
  });
});

describe('isMissionVisionIncomplete', () => {
  it('is incomplete when any of the six fields is blank', () => {
    expect(
      isMissionVisionIncomplete(
        JSON.stringify({
          mission: 'M',
          missionTitle: 'MT',
          missionLabel: 'ML',
          vision: 'V',
          visionTitle: 'VT',
          // visionLabel intentionally missing
        }),
      ),
    ).toBe(true);
  });

  it('is complete only once all six fields are filled', () => {
    expect(
      isMissionVisionIncomplete(
        JSON.stringify({
          mission: 'M',
          missionTitle: 'MT',
          missionLabel: 'ML',
          vision: 'V',
          visionTitle: 'VT',
          visionLabel: 'VL',
        }),
      ),
    ).toBe(false);
  });

  it('is incomplete when totally blank', () => {
    expect(isMissionVisionIncomplete('')).toBe(true);
  });
});
