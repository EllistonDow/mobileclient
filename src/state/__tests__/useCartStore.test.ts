import { useCartStore } from '../useCartStore';
import type { Product } from '@/src/api/magentoClient';

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: overrides.id ?? 'sku-1',
  name: overrides.name ?? 'Test Product',
  price: overrides.price ?? 10,
  currency: overrides.currency ?? 'CAD',
});

describe('useCartStore', () => {
  beforeEach(() => {
    useCartStore.setState({ items: [] });
  });

  it('adds new items and increments existing ones', () => {
    const product = makeProduct();
    useCartStore.getState().addToCart(product, 2);
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0]?.quantity).toBe(2);

    useCartStore.getState().addToCart(product, 1);
    expect(useCartStore.getState().items[0]?.quantity).toBe(3);
  });

  it('removes items when quantity is set to zero', () => {
    const product = makeProduct({ id: 'sku-2' });
    useCartStore.getState().addToCart(product, 1);
    useCartStore.getState().setQuantity('sku-2', 0);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it('clears the cart', () => {
    useCartStore.getState().addToCart(makeProduct({ id: 'sku-3' }), 1);
    useCartStore.getState().addToCart(makeProduct({ id: 'sku-4' }), 2);
    useCartStore.getState().clearCart();
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it('stores configurable selections metadata', () => {
    const product = makeProduct({ id: 'variant-1', sku: 'variant-1' });
    useCartStore.getState().addToCart(product, 1, {
      parentSku: 'parent-1',
      configurableSelections: [{ optionId: '93', optionValue: 12 }],
    });
    const line = useCartStore.getState().items[0];
    expect(line?.parentSku).toBe('parent-1');
    expect(line?.configurableSelections).toEqual([{ optionId: '93', optionValue: 12 }]);
  });
});
