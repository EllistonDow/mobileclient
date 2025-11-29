/** @jest-environment jsdom */
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { useOrders } from '../useOrders';
import { magentoClient } from '@/src/api/magentoClient';

jest.mock('@/src/api/magentoClient', () => ({
  magentoClient: {
    listOrders: jest.fn(),
  },
}));

describe('useOrders', () => {
  it('resolves order data from the Magento client', async () => {
    (magentoClient.listOrders as jest.Mock).mockResolvedValue([
      {
        id: 'NT-1',
        status: 'processing',
        created_at: new Date().toISOString(),
        total: 120,
        currency: 'CAD',
        items: [],
      },
    ]);
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useOrders(), { wrapper });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.data).toHaveLength(1);
    });
    expect(magentoClient.listOrders).toHaveBeenCalledTimes(1);
  });
});
