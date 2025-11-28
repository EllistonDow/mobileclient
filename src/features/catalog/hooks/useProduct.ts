import { useQuery } from '@tanstack/react-query';
import { magentoClient, type Product } from '@/src/api/magentoClient';

export const productKeys = {
  detail: (id?: string) => ['product', id ?? ''] as const,
};

export const useProduct = (productId?: string) =>
  useQuery<Product, Error>({
    queryKey: productKeys.detail(productId),
    enabled: Boolean(productId),
    retry: 0,
    queryFn: async () => {
      if (!productId) {
        throw new Error('Product id is required');
      }
      return magentoClient.getProduct(productId);
    },
  });
