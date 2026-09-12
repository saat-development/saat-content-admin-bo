import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getMock, postMock, patchMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  patchMock: vi.fn(),
  deleteMock: vi.fn(),
}));

vi.mock('@/lib/api/axios-client', () => ({
  api: { get: getMock, post: postMock, patch: patchMock, delete: deleteMock },
}));

import {
  deleteMedia,
  fetchMedia,
  fetchMediaList,
  fetchMediaSummary,
  replaceMediaFile,
  updateMedia,
  uploadMedia,
} from './media-api';

beforeEach(() => {
  getMock.mockReset();
  postMock.mockReset();
  patchMock.mockReset();
  deleteMock.mockReset();
});

describe('media-api', () => {
  it('fetchMediaList forwards params as-is', async () => {
    getMock.mockResolvedValue({
      data: { data: [], meta: { page: 1, limit: 8, total: 0, totalPages: 0 } },
    });

    await fetchMediaList({ project: 'WATER', page: 2 });

    expect(getMock).toHaveBeenCalledWith('/admin/media', { params: { project: 'WATER', page: 2 } });
  });

  it('fetchMediaSummary omits the project param when not given', async () => {
    getMock.mockResolvedValue({ data: { total: 0 } });

    await fetchMediaSummary();

    expect(getMock).toHaveBeenCalledWith('/admin/media/summary', { params: {} });
  });

  it('fetchMediaSummary includes the project param when given', async () => {
    getMock.mockResolvedValue({ data: { total: 0 } });

    await fetchMediaSummary('WASH');

    expect(getMock).toHaveBeenCalledWith('/admin/media/summary', { params: { project: 'WASH' } });
  });

  it('uploadMedia builds a FormData payload with only the provided optional fields', async () => {
    const asset = { id: 'media-1' };
    postMock.mockResolvedValue({ data: asset });
    const file = new File(['data'], 'photo.png', { type: 'image/png' });

    const result = await uploadMedia({ file, project: 'WATER', altText: 'Alt' });

    expect(postMock).toHaveBeenCalledWith(
      '/admin/media',
      expect.any(FormData),
      expect.objectContaining({ headers: { 'Content-Type': undefined } }),
    );
    const form = postMock.mock.calls[0][1] as FormData;
    expect(form.get('file')).toBe(file);
    expect(form.get('project')).toBe('WATER');
    expect(form.get('altText')).toBe('Alt');
    expect(form.get('caption')).toBeNull();
    expect(result).toBe(asset);
  });

  it('fetchMedia GETs the media detail route', async () => {
    const detail = { id: 'media-1' };
    getMock.mockResolvedValue({ data: detail });

    const result = await fetchMedia('media-1');

    expect(getMock).toHaveBeenCalledWith('/admin/media/media-1');
    expect(result).toBe(detail);
  });

  it('updateMedia PATCHes metadata to the media route', async () => {
    const updated = { id: 'media-1', altText: 'New' };
    patchMock.mockResolvedValue({ data: updated });

    const result = await updateMedia('media-1', { altText: 'New' });

    expect(patchMock).toHaveBeenCalledWith('/admin/media/media-1', { altText: 'New' });
    expect(result).toBe(updated);
  });

  it('deleteMedia DELETEs the media route', async () => {
    deleteMock.mockResolvedValue({});

    await deleteMedia('media-1');

    expect(deleteMock).toHaveBeenCalledWith('/admin/media/media-1');
  });

  it('replaceMediaFile PATCHes a FormData payload to the file sub-route', async () => {
    const asset = { id: 'media-1' };
    patchMock.mockResolvedValue({ data: asset });
    const file = new File(['data'], 'new.png', { type: 'image/png' });

    const result = await replaceMediaFile('media-1', { file });

    expect(patchMock).toHaveBeenCalledWith(
      '/admin/media/media-1/file',
      expect.any(FormData),
      expect.objectContaining({ headers: { 'Content-Type': undefined } }),
    );
    const form = patchMock.mock.calls[0][1] as FormData;
    expect(form.get('file')).toBe(file);
    expect(result).toBe(asset);
  });
});
