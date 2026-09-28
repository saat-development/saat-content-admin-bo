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
    it('slug="water" never dispatches a WASH-specific guided editor for a sectionKey WATER does not itself register', () => {
      // "home-services" is a real WASH-only key (see wash-standard-card-
      // sections.ts, itemLabel "Service") — WATER's own registry has no
      // section using that string. A WATER admin who happened to have a
      // section with this sectionKey must only ever get the generic
      // sectionType === "Cards" guided editor (labeled "+ Add Card"), never
      // WASH's "+ Add Service" editor.
      renderEditorForProject('water', 'home-services', 'Cards', '', vi.fn());

      expect(screen.queryByRole('button', { name: '+ Add Service' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: '+ Add Card' })).toBeInTheDocument();
    });

    it('slug="water" + sectionKey "home-benefits" dispatches WATER\'s own guided editor (not a WASH leak — both projects independently register this key)', () => {
      renderEditorForProject('water', 'home-benefits', 'Cards', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Benefit' })).toBeInTheDocument();
    });

    it('slug="wash" never dispatches a WATER-specific guided editor even if sectionKey matches one', () => {
      // WATER's curated "Business Solutions" cards section uses itemLabel
      // "Solution" (see water-standard-card-sections.ts). A WASH section
      // that happened to share the sectionKey must not pick that up.
      renderEditorForProject('wash', 'solutions-business', 'Cards', '', vi.fn());

      expect(screen.queryByRole('button', { name: '+ Add Solution' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: '+ Add Card' })).toBeInTheDocument();
    });

    it("reuses the shared ContactInfoEditor for WATER's CONTACT_INFO section", () => {
      renderEditorForProject('water', 'contact-info', 'CONTACT', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Contact Item' })).toBeInTheDocument();
    });

    it("reuses the shared ContactOfficeEditor for WATER's CONTACT_LOCATION section", () => {
      renderEditorForProject('water', 'contact-location', 'CONTACT', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Office Detail' })).toBeInTheDocument();
    });

    it("the same sectionKey string ('contact-info') renders genuinely different fields per project — proves isolation, not accidental sharing", () => {
      // Both projects' own contact-info dispatch to the same ContactInfoEditor
      // component, but only WATER's passes showLinkFields — if project
      // scoping ever broke, WASH would start showing WATER-only fields (or
      // vice versa) for the identical key string.
      const oneItem = JSON.stringify({ items: [{ icon: '', title: '', value: '' }] });
      const washRender = renderEditorForProject(
        'wash',
        'contact-info',
        'Contact',
        oneItem,
        vi.fn(),
      );
      expect(screen.queryByLabelText('Link')).not.toBeInTheDocument();
      washRender.unmount();

      renderEditorForProject('water', 'contact-info', 'CONTACT', oneItem, vi.fn());
      expect(screen.getByLabelText('Link')).toBeInTheDocument();
    });

    it('about-hero dispatches independently per project: WASH keeps StandardCardsEditor, WATER now gets WaterHeroEditor', () => {
      // WASH's about-hero is still a Cards-shaped section (its own
      // wash-standard-card-sections.ts config), but WATER's about-hero is
      // now a real Hero section (GUIDED_WATER_HERO_SECTION_KEYS) — removed
      // from water-standard-card-sections.ts — so the two projects diverge
      // for the same sectionKey string rather than one shared lookup
      // deciding for both.
      const washRender = renderEditorForProject('wash', 'about-hero', 'Hero', '', vi.fn());
      expect(screen.getByRole('button', { name: '+ Add Highlight' })).toBeInTheDocument();
      washRender.unmount();

      // WaterHeroEditor's image list uses a MediaPickerDialog, which queries
      // via react-query — needs a QueryClientProvider, unlike the other
      // guided editors above.
      renderWithQueryClient(
        <StructuredContentEditor
          slug="water"
          sectionKey="about-hero"
          sectionType="HERO"
          value=""
          onChange={() => {}}
        />,
      );
      expect(screen.queryByRole('button', { name: '+ Add Highlight' })).not.toBeInTheDocument();
      expect(screen.getByText('Hero Images')).toBeInTheDocument();
    });

    it("does not dispatch any guided editor for a WASH-only Contact key ('contact-office') under project WATER, even with a matching sectionType", () => {
      // contact-office is real for WASH but was never part of WATER's own
      // 4-section Contact restructure (contact-hero/info/location/cta) — a
      // WATER row can't be saved under it (registry validation blocks that),
      // but if one somehow existed, this section's WATER-scoped guided sets
      // must not pick it up just because WASH's do.
      renderEditorForProject('water', 'contact-office', 'CONTACT', '', vi.fn());

      expect(screen.queryByRole('button', { name: '+ Add Contact Item' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: '+ Add Office Detail' })).not.toBeInTheDocument();
    });

    it('dispatches WaterHeroEditor for contact-hero and solutions-hero, not the Additional Content placeholder', () => {
      const contactRender = renderWithQueryClient(
        <StructuredContentEditor
          slug="water"
          sectionKey="contact-hero"
          sectionType="HERO"
          value=""
          onChange={() => {}}
        />,
      );
      expect(screen.queryByText(/doesn't use Additional Content/i)).not.toBeInTheDocument();
      expect(screen.getByText('Hero Images')).toBeInTheDocument();
      contactRender.unmount();

      renderWithQueryClient(
        <StructuredContentEditor
          slug="water"
          sectionKey="solutions-hero"
          sectionType="HERO"
          value=""
          onChange={() => {}}
        />,
      );
      expect(screen.queryByText(/doesn't use Additional Content/i)).not.toBeInTheDocument();
      expect(screen.getByText('Hero Images')).toBeInTheDocument();
    });

    it('ABOUT_WHO_WE_ARE no longer gets the text-only treatment — it has its own guided editor', () => {
      renderEditorForProject('water', 'about-who-we-are', 'ABOUT', '', vi.fn());

      expect(screen.queryByText(/doesn't use Additional Content/i)).not.toBeInTheDocument();
      expect(screen.getByText('Cards')).toBeInTheDocument();
    });
  });

  describe('WATER About/Contact 9+4 restructure — every new/renamed sectionKey dispatches correctly', () => {
    it('ABOUT_PURPOSE dispatches StandardCardsEditor (3-card grid), not AboutPreviewEditor', () => {
      renderEditorForProject('water', 'about-purpose', 'CUSTOM', '', vi.fn());

      expect(screen.queryByText('Checklist Items')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: '+ Add Point' })).toBeInTheDocument();
    });

    it('ABOUT_MISSION_VISION dispatches the new MissionVisionEditor with title/label/body fields per side', () => {
      renderEditorForProject('water', 'about-mission-vision', 'CUSTOM', '', vi.fn());

      expect(screen.getByLabelText('Mission Body')).toBeInTheDocument();
      expect(screen.getByLabelText('Mission Title')).toBeInTheDocument();
      expect(screen.getByLabelText('Mission Label')).toBeInTheDocument();
      expect(screen.getByLabelText('Vision Body')).toBeInTheDocument();
      expect(screen.getByLabelText('Vision Title')).toBeInTheDocument();
      expect(screen.getByLabelText('Vision Label')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /add/i })).not.toBeInTheDocument();
    });

    it('the old ABOUT_MISSION/ABOUT_VISION keys no longer get the text-only treatment', () => {
      renderEditorForProject('water', 'ABOUT_MISSION', 'ABOUT', '', vi.fn());

      expect(screen.queryByText(/doesn't use Additional Content/i)).not.toBeInTheDocument();
    });

    it('ABOUT_CORE_VALUE dispatches StandardCardsEditor with the renamed "Value" itemLabel', () => {
      renderEditorForProject('water', 'about-core-value', 'CARDS', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Value' })).toBeInTheDocument();
    });

    it('ABOUT_SOLUTION dispatches StandardCardsEditor with a "Solution" itemLabel', () => {
      renderEditorForProject('water', 'about-solution', 'CARDS', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Solution' })).toBeInTheDocument();
    });

    it('ABOUT_GALLERY dispatches the new GalleryEditor (unbounded repeatable list, no stats/secondary button)', () => {
      renderWithQueryClient(
        <StructuredContentEditor
          slug="water"
          sectionKey="about-gallery"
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
          sectionKey="about-partner"
          sectionType="CUSTOM"
          value=""
          onChange={() => {}}
        />,
      );

      expect(screen.getByText('Supported By')).toBeInTheDocument();
      expect(screen.getByText('Strategic Partners')).toBeInTheDocument();
    });

    it('ABOUT_CTA reuses HomeCtaEditor', () => {
      renderEditorForProject('water', 'about-cta', 'CTA', '', vi.fn());

      expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
      expect(screen.getByText('Secondary Button')).toBeInTheDocument();
    });

    it('CONTACT_CTA reuses HomeCtaEditor (replacing the removed CONTACT_HELP)', () => {
      renderEditorForProject('water', 'contact-cta', 'CTA', '', vi.fn());

      expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
    });

    it('the removed CONTACT_HELP key no longer gets the text-only treatment', () => {
      renderEditorForProject('water', 'CONTACT_HELP', 'CONTACT', '', vi.fn());

      expect(screen.queryByText(/doesn't use Additional Content/i)).not.toBeInTheDocument();
    });

    it('CONTACT_LOCATION (renamed from CONTACT_OFFICE) still dispatches ContactOfficeEditor', () => {
      renderEditorForProject('water', 'contact-location', 'CONTACT', '', vi.fn());

      expect(screen.getByRole('button', { name: '+ Add Office Detail' })).toBeInTheDocument();
    });

    it('the old CONTACT_OFFICE key no longer dispatches ContactOfficeEditor', () => {
      renderEditorForProject('water', 'CONTACT_OFFICE', 'CONTACT', '', vi.fn());

      expect(screen.queryByRole('button', { name: '+ Add Office Detail' })).not.toBeInTheDocument();
    });
  });
});
