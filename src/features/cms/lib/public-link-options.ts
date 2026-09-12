import type { ProjectSlug } from '@/lib/projects';

export type PublicLinkOption = { label: string; value: string };

export const CUSTOM_LINK_VALUE = '__custom_link__';

export const PUBLIC_LINK_OPTIONS: Record<ProjectSlug, PublicLinkOption[]> = {
  water: [
    { label: 'Home', value: '/' },
    { label: 'About', value: '/about' },
    { label: 'Products', value: '/products' },
    { label: 'Water Solutions', value: '/solutions' },
    { label: 'Articles & Education', value: '/articles' },
    { label: 'FAQ', value: '/faq' },
    { label: 'Contact', value: '/contact' },
  ],
  wash: [
    { label: 'Home', value: '/' },
    { label: 'About', value: '/about' },
    { label: 'Products', value: '/products' },
    { label: 'Laundry Solutions', value: '/solutions' },
    { label: 'How It Works', value: '/how-it-works' },
    { label: 'Laundry Guides', value: '/guides' },
    { label: 'FAQ', value: '/faq' },
    { label: 'Contact', value: '/contact' },
  ],
};
