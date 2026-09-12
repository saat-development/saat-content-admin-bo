import { describe, expect, it } from 'vitest';

import { toTranslationInput, type TranslationFormValues } from './edit-cms-section-form';

const baseValues: TranslationFormValues = {
  title: 'Title',
  subtitle: '',
  description: '',
  buttonText: '',
  buttonUrl: '',
  contentJson: '',
};

describe('toTranslationInput (edit form)', () => {
  it('sends contentJson: {} — not undefined — when the guided editor has been cleared', () => {
    // Regression: sending `undefined` here was previously omitted from
    // the PATCH payload entirely, and the backend only overwrites an
    // existing translation's contentJson when the field is present at
    // all — so removing every FAQ/Card item and saving silently left the
    // old JSON in place. content_json is a NOT NULL jsonb column
    // defaulting to '{}', so {} (not null) is the correct "cleared" value.
    const input = toTranslationInput({ ...baseValues, contentJson: '' });

    expect(input.contentJson).toEqual({});
    expect(input.contentJson).not.toBeUndefined();
  });

  it('parses non-empty contentJson as-is', () => {
    const input = toTranslationInput({
      ...baseValues,
      contentJson: JSON.stringify({ faqs: [{ question: 'Q', answer: 'A' }] }),
    });

    expect(input.contentJson).toEqual({ faqs: [{ question: 'Q', answer: 'A' }] });
  });
});
