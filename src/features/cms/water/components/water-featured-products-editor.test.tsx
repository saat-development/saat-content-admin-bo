import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StructuredContentEditor } from '../../shared/components/structured-content-editor';

function renderFeaturedProducts(
  value: string,
  onChange: (value: string) => void,
  slug: 'water' | 'wash' = 'water',
) {
  return render(
    <StructuredContentEditor
      sectionType="CARDS"
      sectionKey="home-featured-products"
      slug={slug}
      value={value}
      onChange={onChange}
    />,
  );
}

describe('WATER Home FEATURED_PRODUCTS (via StructuredContentEditor)', () => {
  it('dispatches the guided Featured Products editor for WATER + HOME + FEATURED_PRODUCTS', () => {
    renderFeaturedProducts('', () => {});

    expect(screen.getByText('Featured Products')).toBeInTheDocument();
  });

  it('replaces the raw JSON textarea', () => {
    renderFeaturedProducts('', () => {});

    expect(
      screen.queryByPlaceholderText('Optional structured content for this section type, as JSON.'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('Optional structured content for this section, as JSON.'),
    ).not.toBeInTheDocument();
  });

  it('renders the actual Water field: a Product ID per item — not name/price/image/description', () => {
    renderFeaturedProducts(JSON.stringify({ productIds: ['product-001'] }), () => {});

    expect(screen.getByLabelText(/product 1/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue('product-001')).toBeInTheDocument();
    expect(screen.queryByLabelText(/^name$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^price$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^image$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^description$/i)).not.toBeInTheDocument();
  });

  it('shows an empty state with no products yet', () => {
    renderFeaturedProducts('', () => {});

    expect(screen.getByText(/no products yet/i)).toBeInTheDocument();
  });

  it('adding a Product calls onChange with one blank productIds entry', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFeaturedProducts(JSON.stringify({ productIds: [] }), onChange);

    await user.click(screen.getByRole('button', { name: '+ Add Product' }));

    expect(onChange).toHaveBeenCalledWith(JSON.stringify({ productIds: [''] }, null, 2));
  });

  it('editing a product ID serializes it into contentJson', () => {
    const onChange = vi.fn();
    renderFeaturedProducts(JSON.stringify({ productIds: [''] }), onChange);

    fireEvent.change(screen.getByLabelText(/product 1/i), {
      target: { value: 'product-001' },
    });

    expect(onChange).toHaveBeenCalledWith(JSON.stringify({ productIds: ['product-001'] }, null, 2));
  });

  it('removing a product works', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFeaturedProducts(
      JSON.stringify({ productIds: ['product-001', 'product-008', 'product-006'] }),
      onChange,
    );

    const [firstRemove] = screen.getAllByRole('button', { name: 'Remove' });
    await user.click(firstRemove);

    expect(onChange).toHaveBeenCalledWith(
      JSON.stringify({ productIds: ['product-008', 'product-006'] }, null, 2),
    );
  });

  it('hydrates 3 existing featured product IDs from stored contentJson', () => {
    renderFeaturedProducts(
      JSON.stringify({ productIds: ['product-001', 'product-008', 'product-006'] }),
      () => {},
    );

    expect(screen.getByDisplayValue('product-001')).toBeInTheDocument();
    expect(screen.getByDisplayValue('product-008')).toBeInTheDocument();
    expect(screen.getByDisplayValue('product-006')).toBeInTheDocument();
  });

  it('handles undefined/null-like/empty/missing contentJson without crashing', () => {
    expect(() => renderFeaturedProducts('', () => {})).not.toThrow();
    expect(() => renderFeaturedProducts('   ', () => {})).not.toThrow();
    expect(() => renderFeaturedProducts('{}', () => {})).not.toThrow();
    expect(() => renderFeaturedProducts('not json at all', () => {})).not.toThrow();
    expect(() =>
      renderFeaturedProducts(JSON.stringify({ someOtherField: 1 }), () => {}),
    ).not.toThrow();
  });

  it('preserves unrelated legacy contentJson keys when editing productIds', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFeaturedProducts(
      JSON.stringify({ productIds: ['product-001'], legacyField: 'keep me' }),
      onChange,
    );

    await user.click(screen.getByRole('button', { name: '+ Add Product' }));

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(JSON.parse(lastCall)).toEqual({
      legacyField: 'keep me',
      productIds: ['product-001', ''],
    });
  });

  it("does not add a per-card media picker — cards use the product's own image", () => {
    renderFeaturedProducts(JSON.stringify({ productIds: ['product-001'] }), () => {});

    expect(screen.queryByText(/primary media/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /choose image|select image|upload/i }),
    ).not.toBeInTheDocument();
  });

  it('does NOT dispatch the WATER Featured Products editor for slug="wash", even with the same sectionKey', () => {
    renderFeaturedProducts('', () => {}, 'wash');

    expect(screen.queryByText('Featured Products')).not.toBeInTheDocument();
  });

  it('is isolated from other WATER sections: BENEFITS still uses its own editor', () => {
    render(
      <StructuredContentEditor
        sectionType="FEATURES"
        sectionKey="home-benefits"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );
    expect(screen.queryByText('Featured Products')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ Add Benefit' })).toBeInTheDocument();
  });

  it('is isolated from other WATER sections: HOME_ABOUT_PREVIEW still uses its own editor', () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="home-about"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );
    expect(screen.queryByText('Featured Products')).not.toBeInTheDocument();
    expect(screen.getByText('Checklist Items')).toBeInTheDocument();
  });

  it('other WATER Home sections without a mapping still use the generic fallback', () => {
    render(
      <StructuredContentEditor
        sectionType="CUSTOM"
        sectionKey="SOME_UNMAPPED_SECTION"
        slug="water"
        value=""
        onChange={() => {}}
      />,
    );

    expect(screen.queryByText('Featured Products')).not.toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Optional structured content for this section type, as JSON.'),
    ).toBeInTheDocument();
  });
});
