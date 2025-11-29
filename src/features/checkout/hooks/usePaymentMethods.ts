import { useQuery } from '@tanstack/react-query';
import { magentoClient, type CheckoutPaymentMethodPayload, type PaymentMethodQuote } from '@/src/api/magentoClient';
import type { CartLine } from '@/src/state/useCartStore';

type UsePaymentMethodsParams = {
  items: CartLine[];
};

const serializeItemsSignature = (items: CartLine[]) =>
  items
    .map((line) => {
      const selectionKey = JSON.stringify(line.configurableSelections ?? []);
      return `${line.parentSku ?? line.product.sku ?? line.product.id}:${line.quantity}:${selectionKey}`;
    })
    .join('|');

export const usePaymentMethods = ({ items }: UsePaymentMethodsParams) => {
  const payload: CheckoutPaymentMethodPayload = {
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
  };
  return useQuery<PaymentMethodQuote[]>({
    queryKey: ['checkout', 'payment-methods', serializeItemsSignature(items)],
    enabled: Boolean(items.length),
    queryFn: async () => magentoClient.getPaymentMethods(payload),
  });
};
