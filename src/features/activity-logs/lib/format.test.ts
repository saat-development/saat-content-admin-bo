import { describe, expect, it } from 'vitest';

import {
  formatActionLabel,
  formatEntityType,
  formatProjectLabel,
  getActionPillStyle,
  initialsFor,
} from './format';

describe('formatActionLabel', () => {
  it('humanizes a SNAKE_CASE action into Title Case', () => {
    expect(formatActionLabel('SECTION_PUBLISHED')).toBe('Section Published');
    expect(formatActionLabel('LOGIN')).toBe('Login');
  });
});

describe('formatEntityType', () => {
  it('maps a known real entityType to its display label', () => {
    expect(formatEntityType('CMS_SECTION')).toBe('CMS Section');
    expect(formatEntityType('SAATMENU_SETTING')).toBe('SaatMenu Settings');
  });

  it('falls back to a humanized version of an unrecognized entityType', () => {
    expect(formatEntityType('SOME_NEW_ENTITY')).toBe('Some New Entity');
  });
});

describe('getActionPillStyle', () => {
  it.each([
    ['LOGIN', 'auth'],
    ['PASSWORD_CHANGED', 'auth'],
    ['SECTION_CREATED', 'create'],
    ['SECTION_UPDATED', 'update'],
    ['SECTION_PUBLISHED', 'publish'],
    ['SECTION_HIDDEN', 'hide'],
    ['SECTION_ARCHIVED', 'hide'],
    ['MEDIA_DELETED', 'delete'],
  ] as const)('classifies %s as %s', (action, expected) => {
    expect(getActionPillStyle(action)).toBe(expected);
  });
});

describe('formatProjectLabel', () => {
  it('labels a null project as Global', () => {
    expect(formatProjectLabel(null)).toBe('Global');
  });

  it('labels WATER and WASH with their brand names', () => {
    expect(formatProjectLabel('WATER')).toBe('SAAT Water');
    expect(formatProjectLabel('WASH')).toBe('SAAT Wash');
  });
});

describe('initialsFor', () => {
  it('takes the first letter of the first and last name', () => {
    expect(initialsFor('Admin Rasy')).toBe('AR');
  });

  it('takes the first two letters of a single name', () => {
    expect(initialsFor('System')).toBe('SY');
  });
});
