import { describe, expect, it } from 'vitest';

import { getProjectConfig, isProjectSlug, PROJECT_CONFIG, PROJECT_SLUGS } from './project';

describe('project configuration', () => {
  it('contains only water and wash project slugs', () => {
    expect(PROJECT_SLUGS).toEqual(['water', 'wash']);
  });

  it('accepts water as a valid project', () => {
    expect(isProjectSlug('water')).toBe(true);
  });

  it('accepts wash as a valid project', () => {
    expect(isProjectSlug('wash')).toBe(true);
  });

  it('rejects an unsupported project', () => {
    expect(isProjectSlug('test')).toBe(false);
    expect(isProjectSlug('admin')).toBe(false);
    expect(isProjectSlug('')).toBe(false);
  });

  it('maps water to the WATER backend project code', () => {
    expect(PROJECT_CONFIG.water.code).toBe('WATER');
    expect(PROJECT_CONFIG.water.name).toBe('SAAT Water');
  });

  it('maps wash to the WASH backend project code', () => {
    expect(PROJECT_CONFIG.wash.code).toBe('WASH');
    expect(PROJECT_CONFIG.wash.name).toBe('SAAT Wash');
  });

  it('returns the correct project configuration', () => {
    expect(getProjectConfig('water')).toEqual(PROJECT_CONFIG.water);
    expect(getProjectConfig('wash')).toEqual(PROJECT_CONFIG.wash);
  });
});
