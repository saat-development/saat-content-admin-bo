import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from './structured-content-editor';

vi.mock('@/features/media/api/media-api', () => ({
  fetchMediaList: vi.fn().mockResolvedValue({
    data: [],
    meta: { page: 1, limit: 8, total: 0, totalPages: 0 },
  }),
  uploadMedia: vi.fn(),
}));

function renderWithQueryClient(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

function renderEditor(sectionType: string, value: string, onChange: (value: string) => void) {
  return render(
    <StructuredContentEditor sectionType={sectionType} value={value} onChange={onChange} />,
  );
}

function renderEditorForProject(
  slug: 'wash' | 'water',
  sectionKey: string,
  sectionType: string,
  value: string,
  onChange: (value: string) => void,
) {
  return render(
    <StructuredContentEditor
      slug={slug}
      sectionKey={sectionKey}
      sectionType={sectionType}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('StructuredContentEditor', () => {
  it('shows a guided FAQ editor with no raw JSON visible for section type FAQ', () => {
    renderEditor('FAQ', '', vi.fn());

    expect(screen.getByText(/no questions yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('adds a guided FAQ item and emits valid {faqs:[...]} JSON, matching what saatwash-fe already reads', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderEditor('FAQ', '', onChange);

    await user.click(screen.getByRole('button', { name: /add question/i }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ faqs: [{ question: '', answer: '' }] }, null, 2),
    );
  });

  it('lets the admin type into a guided field without ever seeing JSON syntax', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = renderEditor(
      'FAQ',
      JSON.stringify({ faqs: [{ question: '', answer: '' }] }),
      onChange,
    );

    const questionInput = screen.getByPlaceholderText(/how often should i replace the filter/i);
    await user.type(questionInput, 'Is it safe?');

    rerender(
      <StructuredContentEditor
        sectionType="FAQ"
        value={JSON.stringify({ faqs: [{ question: 'Is it safe?', answer: '' }] })}
        onChange={onChange}
      />,
    );

    expect(screen.getByDisplayValue('Is it safe?')).toBeInTheDocument();
    expect(onChange).toHaveBeenCalled();
  });

  it('removes a guided card item and clears the value once none remain', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderEditor(
      'Cards',
      JSON.stringify({ items: [{ title: 'Fast', description: 'Quick setup' }] }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: /remove card/i }));

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('falls back to a raw JSON textarea for section types without a guided editor', () => {
    renderEditor('Hero', '', vi.fn());

    expect(screen.getByPlaceholderText(/optional structured content/i)).toBeInTheDocument();
    expect(screen.getByText(/doesn't have a guided editor yet/i)).toBeInTheDocument();
  });

  it('falls back to raw JSON instead of discarding content that predates the guided editor', () => {
    renderEditor('FAQ', JSON.stringify({ custom: 'legacy shape not faqs[]' }), vi.fn());

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveValue(JSON.stringify({ custom: 'legacy shape not faqs[]' }));
    expect(screen.getByText(/isn't in the guided editor's format/i)).toBeInTheDocument();
  });

  it('preserves unrelated root-level contentJson properties when editing a guided item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderEditor(
      'FAQ',
      JSON.stringify({ faqs: [{ question: 'Q1', answer: '' }], trackingId: 'abc-123' }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: /remove question/i }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ trackingId: 'abc-123', faqs: [] }, null, 2),
    );
  });

  it('associates every guided field with its label for screen readers', () => {
    renderEditor('FAQ', JSON.stringify({ faqs: [{ question: '', answer: '' }] }), vi.fn());

    expect(screen.getByLabelText('Question')).toBeInTheDocument();
    expect(screen.getByLabelText('Answer')).toBeInTheDocument();
  });

  it('keeps guided field labels unique per row when there are multiple items', () => {
    renderEditor(
      'Cards',
      JSON.stringify({
        items: [
          { title: '', description: '' },
          { title: '', description: '' },
        ],
      }),
      vi.fn(),
    );

    const titleInputs = screen.getAllByLabelText('Title');
    expect(titleInputs).toHaveLength(2);
    expect(titleInputs[0].id).not.toBe(titleInputs[1].id);
  });

  it('preserves unrelated root-level contentJson properties when adding a guided item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderEditor('Cards', JSON.stringify({ items: [], trackingId: 'abc-123' }), onChange);

    await user.click(screen.getByRole('button', { name: /add card/i }));

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ trackingId: 'abc-123', items: [{ title: '', description: '' }] }, null, 2),
    );
  });

  describe('project scoping: WATER guided editors must not leak from/into WASH', () => {
    it('slug="water" never dispatches a WASH-specific guided editor even if sectionKey matches one', () => {
      // A WASH admin picking "Benefits" gets the WASH-specific guided Cards
      // editor labeled "+ Add Benefit" (see standard-card-sections.ts). A
      // WATER admin who happens to have a section with the same sectionKey
      // string must only ever get the generic sectionType === "Cards"
      // guided editor (labeled "+ Add Card"), never the WASH-specific one.
      renderEditorForProject('water', 'home-benefits', 'Cards', '', vi.fn());

      expect(screen.queryByRole('button', { name: '+ Add Benefit' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: '+ Add Card' })).toBeInTheDocument();
    });

    it('slug="wash" never dispatches a WATER-specific guided editor even if sectionKey matches one', () => {
      // WATER's curated "Business Solutions" cards section uses itemLabel
      // "Solution" (see water-standard-card-sections.ts). A WASH section
      // that happened to share the sectionKey must not pick that up.
      renderEditorForProject('wash', 'SOLUTIONS_BUSINESS', 'Cards', '', vi.fn());

      expect(screen.queryByRole('button', { name: '+ Add Solution' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: '+ Add Card' })).toBeInTheDocument();
    });

    it("reuses the shared ContactInfoEditor for WATER's CONTACT_INFO section", () => {
      renderEditorForProject('water', 'CONTACT_INFO', 'CONTACT', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Contact Item' })).toBeInTheDocument();
    });

    it("reuses the shared ContactOfficeEditor for WATER's CONTACT_LOCATION section", () => {
      renderEditorForProject('water', 'CONTACT_LOCATION', 'CONTACT', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Office Detail' })).toBeInTheDocument();
    });

    it("does not dispatch WASH's ContactInfoEditor for a WATER section, even with the same sectionType", () => {
      renderEditorForProject('water', 'contact-info', 'CONTACT', '', vi.fn());

      expect(screen.queryByRole('button', { name: '+ Add Contact Item' })).not.toBeInTheDocument();
    });

    it('shows no Additional Content editor for WATER text-only sections (e.g. ABOUT_WHO_WE_ARE)', () => {
      renderEditorForProject('water', 'ABOUT_WHO_WE_ARE', 'ABOUT', '', vi.fn());

      expect(screen.getByText(/doesn't use Additional Content/i)).toBeInTheDocument();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });
  });

  describe('WATER About/Contact 9+4 restructure — every new/renamed sectionKey dispatches correctly', () => {
    it('ABOUT_PURPOSE reuses the same AboutPreviewEditor as HOME_ABOUT_PREVIEW', () => {
      renderEditorForProject('water', 'ABOUT_PURPOSE', 'CUSTOM', '', vi.fn());

      expect(screen.getByText('Checklist Items')).toBeInTheDocument();
    });

    it('ABOUT_MISSION_VISION dispatches the new MissionVisionEditor with exactly 2 labeled fields', () => {
      renderEditorForProject('water', 'ABOUT_MISSION_VISION', 'CUSTOM', '', vi.fn());

      expect(screen.getByLabelText('Mission')).toBeInTheDocument();
      expect(screen.getByLabelText('Vision')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /add/i })).not.toBeInTheDocument();
    });

    it('the old ABOUT_MISSION/ABOUT_VISION keys no longer get the text-only treatment', () => {
      renderEditorForProject('water', 'ABOUT_MISSION', 'ABOUT', '', vi.fn());

      expect(screen.queryByText(/doesn't use Additional Content/i)).not.toBeInTheDocument();
    });

    it('ABOUT_CORE_VALUE dispatches StandardCardsEditor with the renamed "Value" itemLabel', () => {
      renderEditorForProject('water', 'ABOUT_CORE_VALUE', 'CARDS', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Value' })).toBeInTheDocument();
    });

    it('ABOUT_SOLUTION dispatches StandardCardsEditor with a "Solution" itemLabel', () => {
      renderEditorForProject('water', 'ABOUT_SOLUTION', 'CARDS', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Solution' })).toBeInTheDocument();
    });

    it('ABOUT_GALLERY dispatches the new GalleryEditor (bare ImageListEditor, no stats/button)', () => {
      renderWithQueryClient(
        <StructuredContentEditor
          slug="water"
          sectionKey="ABOUT_GALLERY"
          sectionType="CUSTOM"
          value=""
          onChange={() => {}}
        />,
      );

      expect(screen.getByRole('button', { name: '+ Add Image' })).toBeInTheDocument();
      expect(screen.queryByText('Stats')).not.toBeInTheDocument();
      expect(screen.queryByText('Secondary Button')).not.toBeInTheDocument();
    });

    it('ABOUT_PARTNER reuses PartnersEditor with both named groups', () => {
      renderWithQueryClient(
        <StructuredContentEditor
          slug="water"
          sectionKey="ABOUT_PARTNER"
          sectionType="CUSTOM"
          value=""
          onChange={() => {}}
        />,
      );

      expect(screen.getByText('Supported By')).toBeInTheDocument();
      expect(screen.getByText('Strategic Partners')).toBeInTheDocument();
    });

    it('ABOUT_CTA reuses HomeCtaEditor', () => {
      renderEditorForProject('water', 'ABOUT_CTA', 'CTA', '', vi.fn());

      expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
      expect(screen.getByText('Secondary Button')).toBeInTheDocument();
    });

    it('CONTACT_CTA reuses HomeCtaEditor (replacing the removed CONTACT_HELP)', () => {
      renderEditorForProject('water', 'CONTACT_CTA', 'CTA', '', vi.fn());

      expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
    });

    it('the removed CONTACT_HELP key no longer gets the text-only treatment', () => {
      renderEditorForProject('water', 'CONTACT_HELP', 'CONTACT', '', vi.fn());

      expect(screen.queryByText(/doesn't use Additional Content/i)).not.toBeInTheDocument();
    });

    it('CONTACT_LOCATION (renamed from CONTACT_OFFICE) still dispatches ContactOfficeEditor', () => {
      renderEditorForProject('water', 'CONTACT_LOCATION', 'CONTACT', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Office Detail' })).toBeInTheDocument();
    });

    it('the old CONTACT_OFFICE key no longer dispatches ContactOfficeEditor', () => {
      renderEditorForProject('water', 'CONTACT_OFFICE', 'CONTACT', '', vi.fn());

      expect(screen.queryByRole('button', { name: '+ Add Office Detail' })).not.toBeInTheDocument();
    });
  });
});
