import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getMock, postMock, putMock, patchMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  putMock: vi.fn(),
  patchMock: vi.fn(),
  deleteMock: vi.fn(),
}));

vi.mock('@/lib/api/axios-client', () => ({
  api: { get: getMock, post: postMock, put: putMock, patch: patchMock, delete: deleteMock },
}));

import {
  createCmsSection,
  createCmsSectionWithTranslations,
  deleteCmsSection,
  fetchCmsSectionById,
  fetchCmsSections,
  fetchCmsSectionStats,
  reorderCmsSections,
  saveCmsSection,
  updateCmsSection,
  updateCmsSectionStatus,
  upsertCmsSectionTranslation,
} from './cms-api';

beforeEach(() => {
  getMock.mockReset();
  postMock.mockReset();
  putMock.mockReset();
  patchMock.mockReset();
  deleteMock.mockReset();
});

describe('cms-api', () => {
  it('fetchCmsSections requests the given project, page and limit, defaulting when omitted', async () => {
    getMock.mockResolvedValue({
      data: { data: [], meta: { page: 1, limit: 8, total: 0, totalPages: 0 } },
    });

    await fetchCmsSections('WATER', {});

    expect(getMock).toHaveBeenCalledWith('/admin/cms-sections', {
      params: { project: 'WATER', page: 1, limit: 8 },
    });
  });

  it('fetchCmsSections includes status only when provided', async () => {
    getMock.mockResolvedValue({
      data: { data: [], meta: { page: 2, limit: 5, total: 0, totalPages: 0 } },
    });

    await fetchCmsSections('WASH', { page: 2, limit: 5, status: 'DRAFT' });

    expect(getMock).toHaveBeenCalledWith('/admin/cms-sections', {
      params: { project: 'WASH', page: 2, limit: 5, status: 'DRAFT' },
    });
  });

  it('fetchCmsSectionStats aggregates counts across all five status queries', async () => {
    const make = (total: number) => ({ data: { meta: { total } } });
    getMock
      .mockResolvedValueOnce(make(10))
      .mockResolvedValueOnce(make(3))
      .mockResolvedValueOnce(make(4))
      .mockResolvedValueOnce(make(2))
      .mockResolvedValueOnce(make(1));

    const stats = await fetchCmsSectionStats('WATER');

    expect(stats).toEqual({ total: 10, published: 3, draft: 4, hidden: 2, archived: 1 });
    expect(getMock).toHaveBeenCalledTimes(5);
  });

  it('createCmsSection posts the payload and returns the created section', async () => {
    const created = { id: 'section-1' };
    postMock.mockResolvedValue({ data: created });

    const payload = {
      project: 'WATER' as const,
      pageKey: 'Home',
      sectionKey: 'hero',
      sectionType: 'Hero',
    };
    const result = await createCmsSection(payload);

    expect(postMock).toHaveBeenCalledWith('/admin/cms-sections', payload);
    expect(result).toBe(created);
  });

  it('createCmsSectionWithTranslations posts to the combined create route with the payload', async () => {
    const created = { id: 'section-1', translations: [{ language: 'EN' }] };
    postMock.mockResolvedValue({ data: created });

    const payload = {
      project: 'WATER' as const,
      pageKey: 'Home',
      sectionKey: 'hero',
      sectionType: 'Hero',
      translations: { EN: { title: 'Hi' } },
    };
    const result = await createCmsSectionWithTranslations(payload);

    expect(postMock).toHaveBeenCalledWith('/admin/cms-sections/with-translations', payload);
    expect(result).toBe(created);
  });

  it('saveCmsSection PATCHes the combined save route with the payload', async () => {
    const saved = { id: 'section-1', pageKey: 'About' };
    patchMock.mockResolvedValue({ data: saved });

    const payload = {
      section: { pageKey: 'About' },
      translations: { EN: { title: 'Hi' } },
    };
    const result = await saveCmsSection('section-1', payload);

    expect(patchMock).toHaveBeenCalledWith('/admin/cms-sections/section-1/save', payload);
    expect(result).toBe(saved);
  });

  it('upsertCmsSectionTranslation PUTs to the section/language route', async () => {
    putMock.mockResolvedValue({ data: { title: 'Hi' } });

    const result = await upsertCmsSectionTranslation('section-1', 'EN', { title: 'Hi' });

    expect(putMock).toHaveBeenCalledWith('/admin/cms-sections/section-1/translations/EN', {
      title: 'Hi',
    });
    expect(result).toEqual({ title: 'Hi' });
  });

  it('fetchCmsSectionById GETs the section detail route', async () => {
    const detail = { id: 'section-1' };
    getMock.mockResolvedValue({ data: detail });

    const result = await fetchCmsSectionById('section-1');

    expect(getMock).toHaveBeenCalledWith('/admin/cms-sections/section-1');
    expect(result).toBe(detail);
  });

  it('updateCmsSection PATCHes the section route with the given payload', async () => {
    const updated = { id: 'section-1', pageKey: 'About' };
    patchMock.mockResolvedValue({ data: updated });

    const result = await updateCmsSection('section-1', { pageKey: 'About' });

    expect(patchMock).toHaveBeenCalledWith('/admin/cms-sections/section-1', { pageKey: 'About' });
    expect(result).toBe(updated);
  });

  it('updateCmsSectionStatus PATCHes the status sub-route', async () => {
    const updated = { id: 'section-1', status: 'PUBLISHED' };
    patchMock.mockResolvedValue({ data: updated });

    const result = await updateCmsSectionStatus('section-1', 'PUBLISHED');

    expect(patchMock).toHaveBeenCalledWith('/admin/cms-sections/section-1/status', {
      status: 'PUBLISHED',
    });
    expect(result).toBe(updated);
  });

  it('deleteCmsSection DELETEs the section route', async () => {
    deleteMock.mockResolvedValue({});

    await deleteCmsSection('section-1');

    expect(deleteMock).toHaveBeenCalledWith('/admin/cms-sections/section-1');
  });

  it('reorderCmsSections PATCHes the reorder route with the payload', async () => {
    const reordered = [{ id: 'section-1' }];
    patchMock.mockResolvedValue({ data: reordered });

    const payload = {
      project: 'WATER' as const,
      pageKey: 'Home',
      items: [{ id: 'section-1', displayOrder: 1 }],
    };
    const result = await reorderCmsSections(payload);

    expect(patchMock).toHaveBeenCalledWith('/admin/cms-sections/reorder', payload);
    expect(result).toBe(reordered);
  });
});
