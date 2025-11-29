import { useQuery } from '@tanstack/react-query';
import { magentoClient, type AccountAddress } from '@/src/api/magentoClient';
import type { CartLine } from '@/src/state/useCartStore';
import type { ShippingMethod } from '@/src/state/useCheckoutStore';

type UseShippingMethodsParams = {
  address?: AccountAddress | null;
  items: CartLine[];
};

const serializeItemsKey = (items: CartLine[]) =>
  items
    .map((line) => {
      const selectionKey = JSON.stringify(line.configurableSelections ?? []);
      return `${line.parentSku ?? line.product.sku ?? line.product.id}:${line.quantity}:${selectionKey}`;
    })
    .join('|');

export const useShippingMethods = ({ address, items }: UseShippingMethodsParams) => {
  const signature = serializeItemsKey(items);
  return useQuery<ShippingMethod[]>({
    queryKey: ['checkout', 'shipping-methods', address?.id ?? address?.street?.[0], signature],
    enabled: Boolean(address && items.length),
    queryFn: async () =>
      magentoClient
        .estimateShippingMethods({
          items: items.map((line) => ({
            productId: line.product.id,
            sku: line.product.sku,
            name: line.product.name,
            quantity: line.quantity,
            price: line.product.price ?? 0,
            currency: line.product.currency,
            image: line.product.image,
            parentSku: line.parentSku,
            configurableSelections: line.configurableSelections,
          })),
          shippingAddressId: address?.id,
          shippingAddress: address ?? undefined,
        })
        .then((methods) =>
          methods.map((method) => ({
            id: method.id,
            carrierCode: method.carrierCode,
            methodCode: method.methodCode,
            label: method.label,
            price: method.amount,
            detail: method.detail ?? method.methodTitle ?? method.carrierTitle,
          })),
        ),
  });
};
