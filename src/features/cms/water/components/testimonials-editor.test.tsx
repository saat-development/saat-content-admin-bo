import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

function renderTestimonials(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="CUSTOM"
      sectionKey="home-testimonials"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('WATER Home TESTIMONIALS (via StructuredContentEditor)', () => {
  it('dispatches the guided Testimonials editor for WATER + HOME + TESTIMONIALS', () => {
    renderTestimonials('', () => {});

    expect(screen.getByText('Testimonials')).toBeInTheDocument();
    expect(screen.getByLabelText('Title Highlight')).toBeInTheDocument();
  });

  it('does NOT dispatch for WASH, even with the same sectionKey', () => {
    renderTestimonials('', () => {}, 'wash');

    expect(screen.queryByLabelText('Title Highlight')).not.toBeInTheDocument();
  });

  it('shows an empty state with no testimonials yet', () => {
    renderTestimonials('', () => {});

    expect(screen.getByText(/no testimonials yet/i)).toBeInTheDocument();
  });

  it('adding a Testimonial calls onChange with one blank item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderTestimonials(JSON.stringify({ testimonials: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Testimonial' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).testimonials).toEqual([{ message: '', name: '', role: '' }]);
  });

  it('removing a testimonial works', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderTestimonials(
      JSON.stringify({
        testimonials: [
          { message: 'Great!', name: 'Sokha', role: 'Owner' },
          { message: 'Love it!', name: 'Dara', role: 'Manager' },
        ],
      }),
      onChange,
    );

    const [firstRemove] = screen.getAllByRole('button', { name: 'Remove Testimonial' });
    await user.click(firstRemove);

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).testimonials).toHaveLength(1);
    expect(JSON.parse(lastCall).testimonials[0].name).toBe('Dara');
  });

  it('hydrates existing testimonials from stored contentJson', () => {
    renderTestimonials(
      JSON.stringify({
        title2: 'Trusted By Many.',
        testimonials: [{ message: 'Great service!', name: 'Sokha Chan', role: 'Shop Owner' }],
      }),
      () => {},
    );

    expect(screen.getByDisplayValue('Trusted By Many.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Great service!')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Sokha Chan')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Shop Owner')).toBeInTheDocument();
  });

  it('migrates legacy titleHighlight into title2 on load, and stops persisting the old key on save (regression: previously silently deleted the heading)', () => {
    const onChange = vi.fn();
    renderTestimonials(
      JSON.stringify({
        titleHighlight: 'Trusted By Many.',
        testimonials: [{ message: '', name: '', role: '' }],
      }),
      onChange,
    );

    expect(screen.getByDisplayValue('Trusted By Many.')).toBeInTheDocument();

    fireEvent.change(screen.getAllByLabelText('Message')[0], { target: { value: 'New message.' } });

    const lastCall = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string);
    expect(lastCall.title2).toBe('Trusted By Many.');
    expect(lastCall.titleHighlight).toBeUndefined();
  });

  it('editing a testimonial field serializes into contentJson', () => {
    const onChange = vi.fn();
    renderTestimonials(
      JSON.stringify({ testimonials: [{ message: '', name: '', role: '' }] }),
      onChange,
    );

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Sokha' } });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall).testimonials[0].name).toBe('Sokha');
  });

  it('handles empty/null-like/malformed contentJson without crashing', () => {
    expect(() => renderTestimonials('', () => {})).not.toThrow();
    expect(() => renderTestimonials('{}', () => {})).not.toThrow();
    expect(() => renderTestimonials('not json', () => {})).not.toThrow();
  });

  it('does not add a rating/star field — always 5 stars, frontend-owned', () => {
    renderTestimonials(
      JSON.stringify({ testimonials: [{ message: 'A', name: 'B', role: 'C' }] }),
      () => {},
    );

    expect(screen.queryByLabelText(/rating|star/i)).not.toBeInTheDocument();
  });

  it('other WATER sections (PARTNERS_LOGOS) remain unaffected', () => {
    // PARTNERS_LOGOS's Logo URL fields open a Media Library picker, which
    // needs a QueryClient ancestor even when the picker itself stays closed.
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <StructuredContentEditor
          sectionType="CUSTOM"
          sectionKey="home-partners"
          slug="water"
          value=""
          onChange={() => {}}
        />
      </QueryClientProvider>,
    );

    expect(screen.queryByText('Testimonials')).not.toBeInTheDocument();
  });
});
