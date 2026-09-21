import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StructuredContentEditor } from '../shared/components/structured-content-editor';

// Audit finding: about-who-we-are/about-mission/about-vision/contact-hero/
// contact-help are text-only per saatwash-fe (no contentJson read at all),
// but before this fix they had no guided-editor match and fell through to
// the generic raw-JSON textarea — exposing raw JSON to a normal admin for a
// field the public site never reads. This proves that gap is closed.
describe.each([
  'about-who-we-are',
  'about-mission',
  'about-vision',
  'contact-hero',
  'contact-help',
])('StructuredContentEditor for text-only section "%s"', (sectionKey) => {
  it('shows a plain note instead of a raw JSON textarea', () => {
    render(
      <StructuredContentEditor
        sectionType="About"
        sectionKey={sectionKey}
        slug="wash"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.getByText(/doesn't use additional content/i)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
