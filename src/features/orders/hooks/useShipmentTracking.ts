import { useQuery } from '@tanstack/react-query';
import { magentoClient, type ShipmentTracking } from '@/src/api/magentoClient';

export const trackingKeys = {
  detail: (trackingNumber?: string) => ['tracking', trackingNumber ?? ''] as const,
};

export const useShipmentTracking = (trackingNumber?: string) =>
  useQuery<ShipmentTracking>({
    queryKey: trackingKeys.detail(trackingNumber),
    enabled: Boolean(trackingNumber),
    queryFn: async () => {
      if (!trackingNumber) {
        throw new Error('Tracking number is required');
      }
      return magentoClient.trackShipment(trackingNumber);
    },
    staleTime: 60_000,
  });
