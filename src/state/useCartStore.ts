import { create } from 'zustand';
import type { Product } from '@/src/api/magentoClient';

type CartLine = {
  product: Product;
  quantity: number;
};

type CartStore = {
  items: CartLine[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
};

export const useCartStore = create<CartStore>((set) => ({
  items: [],
  addToCart: (product, quantity = 1) =>
    set((state) => {
      const existing = state.items.find((line) => line.product.id === product.id);
      if (existing) {
        return {
          items: state.items.map((line) =>
            line.product.id === product.id
              ? { ...line, quantity: line.quantity + quantity }
              : line,
          ),
        };
      }
      return {
        items: [...state.items, { product, quantity }],
      };
    }),
  removeFromCart: (productId) =>
    set((state) => ({
      items: state.items.filter((line) => line.product.id !== productId),
    })),
  setQuantity: (productId, quantity) =>
    set((state) => ({
      items: state.items
        .map((line) =>
          line.product.id === productId ? { ...line, quantity: Math.max(0, quantity) } : line,
        )
        .filter((line) => line.quantity > 0),
    })),
  clearCart: () => set({ items: [] }),
}));
