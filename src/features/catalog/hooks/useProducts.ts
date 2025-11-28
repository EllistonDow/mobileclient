import { useInfiniteQuery } from '@tanstack/react-query';
import { magentoClient } from '@/src/api/magentoClient';

export const productsKeys = {
  all: ['products'] as const,
  list: (filters?: {
    search?: string;
    categoryId?: string;
    sortField?: string;
    sortDirection?: 'ASC' | 'DESC';
    pageSize?: number;
  }) =>
    [
      ...productsKeys.all,
      filters?.search ?? '',
      filters?.categoryId ?? '',
      filters?.sortField ?? '',
      filters?.sortDirection ?? '',
      filters?.pageSize ?? '',
    ] as const,
};

export type ProductFilters = {
  search?: string;
  categoryId?: string;
  sortField?: string;
  sortDirection?: 'ASC' | 'DESC';
  pageSize?: number;
};

export const useProducts = (filters?: ProductFilters) => {
  const query = useInfiniteQuery({
    queryKey: productsKeys.list(filters),
    initialPageParam: 1,
    retry: 0,
    queryFn: async ({ pageParam }) => {
      try {
        return await magentoClient.listProducts({
          search: filters?.search,
          categoryId: filters?.categoryId,
          sortField: filters?.sortField,
          sortDirection: filters?.sortDirection,
          pageSize: filters?.pageSize,
          page: pageParam,
        });
      } catch (error) {
        console.warn('[products] request failed', error);
        return { data: [], pagination: undefined };
      }
    },
    getNextPageParam: (lastPage) => {
      const meta = lastPage.pagination;
      if (!meta) return undefined;
      return meta.current_page < meta.total_pages ? meta.current_page + 1 : undefined;
    },
  });

  const flattened = query.data ? query.data.pages.flatMap((page) => page.data) : [];
  return {
    ...query,
    products: flattened,
  };
};
