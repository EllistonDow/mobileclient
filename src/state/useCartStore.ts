import { create } from 'zustand';
import type { Product } from '@/src/api/magentoClient';

type ConfigurableSelection = {
  optionId: string;
  optionValue: number;
};

export type CartLine = {
  product: Product;
  quantity: number;
  parentSku?: string;
  configurableSelections?: ConfigurableSelection[];
};

type AddToCartOptions = {
  parentSku?: string;
  configurableSelections?: ConfigurableSelection[];
};

type CouponRule = {
  label: string;
  description: string;
  type: 'percent' | 'flat';
  value: number;
  minSubtotal?: number;
};

type AppliedCoupon = CouponRule & {
  code: string;
};

type CouponResult = {
  success: boolean;
  message: string;
};

type CartStore = {
  items: CartLine[];
  coupon: AppliedCoupon | null;
  addToCart: (product: Product, quantity?: number, options?: AddToCartOptions) => void;
  removeFromCart: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => CouponResult;
  removeCoupon: () => void;
};

const COUPONS: Record<string, CouponRule> = {
  SAVE10: {
    label: 'Save 10%',
    description: '10% off orders over $150',
    type: 'percent',
    value: 0.1,
    minSubtotal: 150,
  },
  FREESHIP: {
    label: 'Shipping Credit',
    description: '$15 credit toward delivery fees on $75+ orders',
    type: 'flat',
    value: 15,
    minSubtotal: 75,
  },
  WELCOME5: {
    label: 'Welcome Gift',
    description: '$5 off your first cart',
    type: 'flat',
    value: 5,
  },
};

const normalizeCode = (code: string) => code.trim().toUpperCase();

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  coupon: null,
  addToCart: (product, quantity = 1, options) =>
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
        items: [
          ...state.items,
          {
            product,
            quantity,
            parentSku: options?.parentSku,
            configurableSelections: options?.configurableSelections,
          },
        ],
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
  clearCart: () => set({ items: [], coupon: null }),
  applyCoupon: (code) => {
    const normalized = normalizeCode(code);
    if (!normalized) {
      return { success: false, message: 'Enter a promo code to apply it.' };
    }
    const rule = COUPONS[normalized];
    if (!rule) {
      return { success: false, message: 'That promo code is not recognized.' };
    }
    const subtotal = get().items.reduce((sum, line) => sum + (line.product.price ?? 0) * line.quantity, 0);
    if (subtotal <= 0) {
      return { success: false, message: 'Add items to your cart before applying a promo code.' };
    }
    if (rule.minSubtotal && subtotal < rule.minSubtotal) {
      return {
        success: false,
        message: `This code requires a minimum of $${rule.minSubtotal.toFixed(2)} before tax.`,
      };
    }
    set({ coupon: { ...rule, code: normalized } });
    return { success: true, message: `${normalized} applied.` };
  },
  removeCoupon: () => set({ coupon: null }),
}));
