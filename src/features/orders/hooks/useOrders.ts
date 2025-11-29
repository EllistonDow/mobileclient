import { useQuery } from '@tanstack/react-query';
import { magentoClient, type Order } from '@/src/api/magentoClient';

export const orderKeys = {
  all: ['orders'] as const,
};

type UseOrdersOptions = {
  enabled?: boolean;
  refetchInterval?: number;
};

export const useOrders = (options?: UseOrdersOptions) =>
  useQuery<Order[]>({
    queryKey: orderKeys.all,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval,
    refetchIntervalInBackground: Boolean(options?.refetchInterval),
    queryFn: () => magentoClient.listOrders(),
  });
