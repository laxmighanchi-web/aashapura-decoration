export type DecorCategory = string;

export type FilterOption = 'All' | DecorCategory;

export interface PhotoItem {
  id: string;
  title: string;
  category: DecorCategory;
  src: string;
  aspect: 'portrait' | 'landscape' | 'square';
  isCustom?: boolean;
  createdAt: number;
}

export const BRAND_INFO = {
  name: 'Aashapura Decoration',
  tagline: 'We Decorate • You Celebrate',
  phoneDisplay: '+91 9825946679',
  whatsappDigits: '919825946679',
  location: 'Radhaswami Road, Ranip, Ahmedabad',
  defaultPin: '1999',
} as const;

export const DEFAULT_DECOR_CATEGORIES: readonly string[] = [
  'Wedding',
  'Haldi',
  'Mehndi',
  'Reception',
  'Engagement',
] as const;

export const CATEGORIES: readonly FilterOption[] = [
  'All',
  ...DEFAULT_DECOR_CATEGORIES,
] as const;

export const DECOR_CATEGORIES: readonly DecorCategory[] = DEFAULT_DECOR_CATEGORIES;
