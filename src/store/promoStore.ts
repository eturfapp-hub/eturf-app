import { create } from 'zustand';

interface PromoState {
  activeCode: string | null;
  activeDiscountLabel: string | null;
  setActivePromo: (code: string | null, label?: string | null) => void;
  clearActivePromo: () => void;
}

export const usePromoStore = create<PromoState>((set) => ({
  activeCode: null,
  activeDiscountLabel: null,
  setActivePromo: (code, label = null) => set({ activeCode: code, activeDiscountLabel: label }),
  clearActivePromo: () => set({ activeCode: null, activeDiscountLabel: null }),
}));
