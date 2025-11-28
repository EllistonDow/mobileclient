import { create } from 'zustand';
import { authService, type CustomerProfile } from '@/src/services/authService';
import { storage } from '@/src/services/storage';

const TOKEN_KEY = 'ntca-auth-token';

type AuthState = {
  token?: string;
  customer?: CustomerProfile;
  status: 'idle' | 'loading' | 'authenticated';
  error?: string;
  hydrate: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'idle',
  async hydrate() {
    const stored = await storage.getItem(TOKEN_KEY);
    if (!stored) return;
    set({ token: stored, status: 'loading' });
    try {
      const profile = await authService.profile(stored);
      set({ customer: profile, status: 'authenticated' });
    } catch {
      await storage.deleteItem(TOKEN_KEY);
      set({ token: undefined, customer: undefined, status: 'idle' });
    }
  },
  async login(username, password) {
    set({ status: 'loading', error: undefined });
    try {
      const token = await authService.login(username, password);
      await storage.setItem(TOKEN_KEY, token);
      const profile = await authService.profile(token);
      set({ token, customer: profile, status: 'authenticated' });
    } catch (error) {
      set({ status: 'idle', error: error instanceof Error ? error.message : 'Login failed' });
      throw error;
    }
  },
  async logout() {
    await storage.deleteItem(TOKEN_KEY);
    set({ token: undefined, customer: undefined, status: 'idle', error: undefined });
  },
  async refreshProfile() {
    const token = get().token;
    if (!token) return;
    try {
      const profile = await authService.profile(token);
      set({ customer: profile, status: 'authenticated' });
    } catch {
      await storage.deleteItem(TOKEN_KEY);
      set({ token: undefined, customer: undefined, status: 'idle' });
    }
  },
}));
