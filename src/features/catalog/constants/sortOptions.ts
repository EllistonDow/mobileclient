export type SortOption = {
  label: string;
  field?: string;
  direction?: 'ASC' | 'DESC';
};

export const defaultSortOptions: SortOption[] = [
  { label: 'Featured' },
  { label: 'Price low to high', field: 'price', direction: 'ASC' },
  { label: 'Price high to low', field: 'price', direction: 'DESC' },
];
