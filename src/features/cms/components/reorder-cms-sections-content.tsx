'use client';

import { Check, ChevronDown, ChevronUp, GripVertical } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';
import { cn } from '@/lib/utils';

import { fetchCmsSections, reorderCmsSections } from '../api/cms-api';
import type { CmsSection, CmsSectionStatus } from '../types';

const STATUS_STYLES: Record<CmsSectionStatus, string> = {
  PUBLISHED: 'bg-[#EAF8F1] text-[#16865C]',
  DRAFT: 'bg-[#F0F2F5] text-[#667085]',
  HIDDEN: 'bg-[#FFF6E5] text-[#9A6700]',
  ARCHIVED: 'bg-[#FEEFEE] text-[#C9372C]',
};

function StatusPill({ status }: { status: CmsSectionStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[9px] font-bold',
        STATUS_STYLES[status],
      )}
    >
      <span className="size-[7px] rounded-full bg-current opacity-70" />
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

export function ReorderCmsSectionsContent({ slug }: { slug: ProjectSlug }) {
  const project = PROJECTS[slug];
  const [allSections, setAllSections] = useState<CmsSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedPage, setSelectedPage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [draftOrders, setDraftOrders] = useState<Record<string, string[]>>({});

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setLoadError(null);
        const pageSize = 100;
        let page = 1;
        let totalPages = 1;
        const accumulated: CmsSection[] = [];
        while (page <= totalPages) {
          const res = await fetchCmsSections(project.code, { page, limit: pageSize });
          if (cancelled) return;
          accumulated.push(...res.data);
          totalPages = res.meta.totalPages;
          page += 1;
        }
        setAllSections(accumulated);
      } catch (err: unknown) {
        if (!cancelled)
          setLoadError(err instanceof Error ? err.message : 'Failed to load sections.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [project.code]);

  const pageKeys = useMemo(
    () => [...new Set(allSections.map((s) => s.pageKey))].sort(),
    [allSections],
  );

  const pageKey = selectedPage ?? (pageKeys.length > 0 ? pageKeys[0] : '');
  const orderIds: string[] | null | undefined = draftOrders[pageKey];

  const baseList = useMemo(
    () =>
      allSections
        .filter((s) => s.pageKey === pageKey)
        .sort((a, b) => a.displayOrder - b.displayOrder || a.createdAt.localeCompare(b.createdAt)),
    [allSections, pageKey],
  );

  const ordered = useMemo(() => {
    if (!orderIds) return baseList;
    const byId = new Map(baseList.map((s) => [s.id, s]));
    const list = orderIds.map((id) => byId.get(id)).filter((s): s is CmsSection => Boolean(s));
    for (const s of baseList) {
      if (!list.includes(s)) list.push(s);
    }
    return list;
  }, [baseList, orderIds]);

  const isDirty =
    orderIds !== null && orderIds !== undefined && ordered.some((s, i) => s.id !== baseList[i]?.id);

  const draftPages = Object.keys(draftOrders);
  const hasUnsavedPages = draftPages.length > 0;

  function setDraftForCurrentPage(ids: string[]) {
    if (saving) return;
    setDraftOrders((prev) => ({ ...prev, [pageKey]: ids }));
  }

  function clearDraftForPage(targetPage: string, expectedIds: string[] | null) {
    setDraftOrders((prev) => {
      const currentDraft = prev[targetPage];
      if (currentDraft === undefined) return prev;
      if (
        expectedIds !== null &&
        (currentDraft.length !== expectedIds.length ||
          currentDraft.some((id, i) => id !== expectedIds[i]))
      ) {
        return prev;
      }
      const next = { ...prev };
      delete next[targetPage];
      return next;
    });
  }

  function moveItem(from: number, to: number) {
    if (saving) return;
    const ids = ordered.map((s) => s.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    setDraftForCurrentPage(ids);
  }

  async function handleSave() {
    if (!isDirty || saving) return;
    const savedPage = pageKey;
    const submittedIds = ordered.map((s) => s.id);
    setSaving(true);
    try {
      await reorderCmsSections({
        project: project.code,
        pageKey: savedPage,
        items: submittedIds.map((id, index) => ({ id, displayOrder: index })),
      });
      toast.success('Section order saved');
      setAllSections((prev) =>
        prev.map((s) => {
          const idx = submittedIds.indexOf(s.id);
          return idx >= 0 ? { ...s, displayOrder: idx } : s;
        }),
      );
      clearDraftForPage(savedPage, submittedIds);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save order.');
    } finally {
      setSaving(false);
    }
  }

  const publishedCount = ordered.filter((s) => s.status === 'PUBLISHED').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-saat-muted text-sm">Loading sections...</div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="py-20 text-center">
        <p className="text-sm text-red-600">{loadError}</p>
        <Button
          type="button"
          variant="outline"
          nativeButton={false}
          render={<Link href={`/admin/${slug}/cms`} />}
          className="mt-4 h-10 border-[#CBD3DE] bg-white px-3.5 text-xs font-bold"
        >
          Back to CMS
        </Button>
      </div>
    );
  }

  return (
    <div>
      {/* Breadcrumb */}
      <div className="mb-3 flex items-center gap-1.5 text-[11px] text-[#7C8798]">
        <Link href={`/admin/${slug}/cms`} className="transition-colors hover:text-[#44546F]">
          CMS Sections
        </Link>
        <span>&#8250;</span>
        <span className="font-semibold text-[#44546F]">Reorder Sections</span>
      </div>

      {/* Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-saat-ink text-[27px] font-bold tracking-tight">
              Reorder CMS Sections
            </h1>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold"
              style={{
                borderColor: `${project.accent}30`,
                background: `${project.accent}14`,
                color: project.accent,
              }}
            >
              <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
              {project.label}
            </span>
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Drag sections into the order they should appear on the public website.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            nativeButton={false}
            render={
              <Link
                href={`/admin/${slug}/cms`}
                onClick={(e) => {
                  if (
                    hasUnsavedPages &&
                    !window.confirm('You have unsaved reorders. Leave without saving?')
                  ) {
                    e.preventDefault();
                  }
                }}
              />
            }
            className="text-saat-ink h-10 border-[#CBD3DE] bg-white px-3.5 text-xs font-bold"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void handleSave()}
            disabled={!isDirty || saving}
            className="bg-saat-blue hover:bg-saat-dark h-10 px-3.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check className="size-4" />
            {saving ? 'Saving...' : 'Save Order'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-4.5">
        {/* Main card */}
        <section className="border-saat-border overflow-hidden rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
          <div className="flex items-center justify-between gap-3 border-b border-[#EDF0F4] px-4.5 py-4">
            <div>
              <h3 className="text-saat-ink text-sm font-semibold">Page Sections</h3>
              <p className="text-saat-muted mt-1 text-[10px] leading-relaxed">
                Only sections for the selected page are reordered together.
              </p>
            </div>
            <select
              aria-label="Select page"
              value={pageKey}
              disabled={saving}
              onChange={(e) => setSelectedPage(e.target.value)}
              className="border-saat-border text-saat-ink h-9 min-w-[145px] rounded-lg border bg-white px-2.5 text-[11px] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pageKeys.map((key) => (
                <option key={key} value={key}>
                  {key.charAt(0).toUpperCase() + key.slice(1)} Page
                </option>
              ))}
            </select>
          </div>

          <div className="list space-y-2 p-2.5">
            {ordered.length === 0 ? (
              <p className="text-saat-muted p-8 text-center text-xs">
                No sections on this page yet.
              </p>
            ) : (
              ordered.map((section, index) => (
                <div
                  key={section.id}
                  draggable={!saving}
                  onDragStart={() => {
                    if (!saving) setDraggingIndex(index);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!saving && draggingIndex !== null && draggingIndex !== index) {
                      moveItem(draggingIndex, index);
                      setDraggingIndex(index);
                    }
                  }}
                  onDragEnd={() => setDraggingIndex(null)}
                  onDrop={(e) => e.preventDefault()}
                  className={cn(
                    'border-saat-border flex min-h-[66px] items-center gap-2.5 rounded-lg border bg-white p-2.5 transition-shadow',
                    draggingIndex === index &&
                      'border-[#92B9F5] bg-[#FBFDFF] shadow-[0_8px_20px_rgba(0,82,204,.12)]',
                  )}
                >
                  <span className="flex shrink-0 cursor-grab flex-col text-[#9AA5B4]">
                    <GripVertical className="size-4" />
                  </span>
                  <div className="flex shrink-0 flex-col gap-0.5">
                    <button
                      type="button"
                      aria-label={`Move ${section.sectionKey} up`}
                      disabled={saving || index === 0}
                      onClick={() => moveItem(index, index - 1)}
                      className="grid size-6 place-items-center rounded border border-transparent text-[#7C8798] transition-colors hover:bg-gray-100 hover:text-[#344054] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronUp className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${section.sectionKey} down`}
                      disabled={saving || index === ordered.length - 1}
                      onClick={() => moveItem(index, index + 1)}
                      className="grid size-6 place-items-center rounded border border-transparent text-[#7C8798] transition-colors hover:bg-gray-100 hover:text-[#344054] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronDown className="size-3.5" />
                    </button>
                  </div>
                  <span className="grid size-[34px] shrink-0 place-items-center rounded-lg bg-[#F1F4F8] text-[11px] font-extrabold text-[#536176]">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block truncate text-[11px] font-bold text-[#27364A]">
                      {section.sectionType} &mdash; {section.sectionKey}
                    </strong>
                    <span className="text-saat-muted mt-1 block truncate text-[9px]">
                      {section.sectionKey} &middot; {section.sectionType}
                    </span>
                  </div>
                  <StatusPill status={section.status} />
                </div>
              ))
            )}
          </div>
        </section>

        {/* Sidebar */}
        <aside className="space-y-3.5">
          <article className="border-saat-border rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-4.5 py-4">
              <h3 className="text-saat-ink text-sm font-semibold">How Reordering Works</h3>
            </div>
            <div className="space-y-3 p-4">
              <div className="rounded-lg border border-[#DCE7F7] bg-[#F4F8FE] p-3.5 text-[10px] leading-relaxed text-[#526176]">
                <strong className="mb-1.5 block text-[10px] text-[#344054]">Drag and drop</strong>
                Hold the drag handle and move a section up or down. The number becomes the new
                display order.
              </div>
              <div className="rounded-lg border border-[#DCE7F7] bg-[#F4F8FE] p-3.5 text-[10px] leading-relaxed text-[#526176]">
                <strong className="mb-1.5 block text-[10px] text-[#344054]">Important</strong>
                Reordering changes position only. It does not publish, hide, or archive a section.
              </div>
            </div>
          </article>

          <article className="border-saat-border rounded-xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="border-b border-[#EDF0F4] px-4.5 py-4">
              <h3 className="text-saat-ink text-sm font-semibold">Current Page Summary</h3>
            </div>
            <div className="p-4">
              {[
                { label: 'Page', value: pageKey },
                { label: 'Total sections', value: String(ordered.length) },
                { label: 'Published', value: String(publishedCount) },
                {
                  label: 'Draft / Hidden',
                  value: String(ordered.length - publishedCount),
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between border-b border-[#EDF0F4] py-2.5 text-[10px] last:border-b-0"
                >
                  <span className="text-saat-muted">{row.label}</span>
                  <strong className="text-[#344054]">{row.value}</strong>
                </div>
              ))}
            </div>
          </article>
        </aside>
      </div>

      {/* Save panel */}
      <div className="border-saat-border mt-4 flex items-center justify-between gap-3 rounded-lg border bg-white px-3.5 py-3">
        <div className="text-saat-muted flex items-center gap-2 text-[10px]">
          <span
            className={cn(
              'size-[7px] rounded-full',
              isDirty || hasUnsavedPages ? 'bg-[#E6A700]' : 'bg-[#23A36D]',
            )}
          />
          {isDirty
            ? 'Unsaved order changes'
            : hasUnsavedPages
              ? `Unsaved changes on: ${draftPages.join(', ')}`
              : saving
                ? 'Saving...'
                : 'No changes yet'}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => clearDraftForPage(pageKey, null)}
            disabled={!isDirty}
            className="text-saat-ink h-10 border-[#CBD3DE] bg-white px-3.5 text-xs font-bold disabled:opacity-50"
          >
            Discard Changes
          </Button>
          <Button
            type="button"
            onClick={() => void handleSave()}
            disabled={!isDirty || saving}
            className="bg-saat-blue hover:bg-saat-dark h-10 px-3.5 text-xs font-bold text-white disabled:opacity-50"
          >
            <Check className="size-4" />
            {saving ? 'Saving...' : 'Save Order'}
          </Button>
        </div>
      </div>

      <div className="mt-3.5 rounded-lg border border-dashed border-[#CAD2DE] bg-[#FAFBFC] px-3 py-2.5 text-[10px] leading-relaxed text-[#6B778C]">
        <strong className="text-[#44546F]">Prototype flow:</strong> Drag a section &rarr; order
        numbers update &middot; Save Order &rarr; success then CMS Sections &middot; Cancel /
        Discard &rarr; back without saving.
      </div>
    </div>
  );
}
