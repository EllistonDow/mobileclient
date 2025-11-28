import { useQuery } from '@tanstack/react-query';
import { magentoClient } from '@/src/api/magentoClient';
import { sampleCategories } from '@/src/mocks/sampleData';

export const categoriesKeys = {
  all: ['categories'] as const,
};

export const useCategories = () =>
  useQuery({
    queryKey: categoriesKeys.all,
    retry: 0,
    queryFn: async () => {
      try {
        const payload = await magentoClient.listCategories();
        return payload;
      } catch (error) {
        console.warn('[categories] falling back to mock data', error);
        return sampleCategories;
      }
    },
  });
