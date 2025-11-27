export type SortOption = {
  label: string;
  field?: string;
  direction?: 'ASC' | 'DESC';
};

export const defaultSortOptions: SortOption[] = [
  { label: 'Featured' },
  { label: 'Price ↑', field: 'price', direction: 'ASC' },
  { label: 'Price ↓', field: 'price', direction: 'DESC' },
];
