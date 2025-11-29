import { useQuery } from '@tanstack/react-query';
import { magentoClient, type AccountOrder } from '@/src/api/magentoClient';
import { useAuthStore } from '@/src/state/useAuthStore';

const accountKeys = {
  orders: ['account', 'orders'] as const,
};

export const useAccountOrders = () => {
  const token = useAuthStore((state) => state.token);
  return useQuery<AccountOrder[]>({
    queryKey: accountKeys.orders,
    enabled: Boolean(token),
    queryFn: async () => magentoClient.getAccountOrders(),
  });
};
