import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getMock, postMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  deleteMock: vi.fn(),
}));

vi.mock('@/lib/api/axios-client', () => ({
  api: { get: getMock, post: postMock, delete: deleteMock },
}));

import {
  deleteCmsSectionVersion,
  fetchCmsSectionVersion,
  fetchCmsSectionVersions,
  rollbackCmsSectionVersion,
} from './cms-versions-api';

beforeEach(() => {
  getMock.mockReset();
  postMock.mockReset();
  deleteMock.mockReset();
});

describe('cms-versions-api', () => {
  it('fetchCmsSectionVersions requests the given page, defaulting page/limit when omitted', async () => {
    getMock.mockResolvedValue({
      data: { data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } },
    });

    await fetchCmsSectionVersions('section-1', {});

    expect(getMock).toHaveBeenCalledWith('/admin/cms-sections/section-1/versions', {
      params: { page: 1, limit: 20 },
    });
  });

  it('fetchCmsSectionVersions passes through an explicit page and limit', async () => {
    getMock.mockResolvedValue({
      data: { data: [], meta: { page: 2, limit: 5, total: 0, totalPages: 0 } },
    });

    await fetchCmsSectionVersions('section-1', { page: 2, limit: 5 });

    expect(getMock).toHaveBeenCalledWith('/admin/cms-sections/section-1/versions', {
      params: { page: 2, limit: 5 },
    });
  });

  it('fetchCmsSectionVersion requests the single version detail route', async () => {
    const detail = { id: 'version-1', versionNumber: 1 };
    getMock.mockResolvedValue({ data: detail });

    const result = await fetchCmsSectionVersion('section-1', 'version-1');

    expect(getMock).toHaveBeenCalledWith('/admin/cms-sections/section-1/versions/version-1');
    expect(result).toBe(detail);
  });

  it('deleteCmsSectionVersion requests the delete route for the given section and version', async () => {
    deleteMock.mockResolvedValue({ data: undefined });

    await deleteCmsSectionVersion('section-1', 'version-1');

    expect(deleteMock).toHaveBeenCalledWith('/admin/cms-sections/section-1/versions/version-1');
  });

  it('rollbackCmsSectionVersion posts the payload to the rollback route', async () => {
    const result = {
      rolledBack: true,
      preRollbackVersionNumber: 2,
      preRollbackVersionReused: false,
      warnings: [],
    };
    postMock.mockResolvedValue({ data: result });

    const response = await rollbackCmsSectionVersion('section-1', 'version-1', {
      reason: 'Fixing a typo',
    });

    expect(postMock).toHaveBeenCalledWith(
      '/admin/cms-sections/section-1/versions/version-1/rollback',
      { reason: 'Fixing a typo' },
    );
    expect(response).toBe(result);
  });

  it('rollbackCmsSectionVersion posts an empty payload when no reason is given', async () => {
    postMock.mockResolvedValue({
      data: {
        rolledBack: true,
        preRollbackVersionNumber: 2,
        preRollbackVersionReused: false,
        warnings: [],
      },
    });

    await rollbackCmsSectionVersion('section-1', 'version-1', {});

    expect(postMock).toHaveBeenCalledWith(
      '/admin/cms-sections/section-1/versions/version-1/rollback',
      {},
    );
  });
});
