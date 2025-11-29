import { useQuery } from '@tanstack/react-query';
import { magentoClient, type AccountAddress } from '@/src/api/magentoClient';
import { useAuthStore } from '@/src/state/useAuthStore';

const accountKeys = {
  addresses: ['account', 'addresses'] as const,
};

export const useAccountAddresses = () => {
  const token = useAuthStore((state) => state.token);
  return useQuery<AccountAddress[]>({
    queryKey: accountKeys.addresses,
    enabled: Boolean(token),
    queryFn: async () => magentoClient.getAccountAddresses(),
  });
};
