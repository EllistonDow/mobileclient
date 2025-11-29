import { create } from 'zustand';
import type { AccountAddress } from '@/src/api/magentoClient';

export type ShippingMethod = {
  id: string;
  carrierCode: string;
  methodCode: string;
  label: string;
  price: number;
  detail?: string;
};

export type CheckoutStep = 'shipping' | 'method' | 'payment' | 'review';

type CheckoutStore = {
  step: CheckoutStep;
  shippingAddress: AccountAddress | null;
  shippingMethod: ShippingMethod | null;
  paymentMethod: 'checkmo' | 'credit_card';
  notes: string;
  
  setStep: (step: CheckoutStep) => void;
  setShippingAddress: (address: AccountAddress) => void;
  setShippingMethod: (method: ShippingMethod) => void;
  setPaymentMethod: (method: 'checkmo' | 'credit_card') => void;
  setNotes: (notes: string) => void;
  
  nextStep: () => void;
  previousStep: () => void;
  reset: () => void;
};

const STEPS: CheckoutStep[] = ['shipping', 'method', 'payment', 'review'];

export const useCheckoutStore = create<CheckoutStore>((set, get) => ({
  step: 'shipping',
  shippingAddress: null,
  shippingMethod: null,
  paymentMethod: 'checkmo',
  notes: '',
  
  setStep: (step) => set({ step }),
  
  setShippingAddress: (address) => set({ shippingAddress: address }),
  
  setShippingMethod: (method) => set({ shippingMethod: method }),
  
  setPaymentMethod: (method) => set({ paymentMethod: method }),
  
  setNotes: (notes) => set({ notes }),
  
  nextStep: () => {
    const state = get();
    const currentIndex = STEPS.indexOf(state.step);
    if (currentIndex < STEPS.length - 1) {
      set({ step: STEPS[currentIndex + 1] });
    }
  },
  
  previousStep: () => {
    const state = get();
    const currentIndex = STEPS.indexOf(state.step);
    if (currentIndex > 0) {
      set({ step: STEPS[currentIndex - 1] });
    }
  },
  
  reset: () => {
    set({
      step: 'shipping',
      shippingAddress: null,
      shippingMethod: null,
      paymentMethod: 'checkmo',
      notes: '',
    });
  },
}));
