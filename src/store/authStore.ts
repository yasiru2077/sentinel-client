import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LoginResponse, RegisterResponse } from '@/types';

type AuthUser = {
  userId: string;
  username: string;
  email: string;
};

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (data: LoginResponse | RegisterResponse) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      setAuth: (data) => {
        // Clear any old app state first so new users don't inherit old companies
        localStorage.removeItem('sentinel_app_state');
        localStorage.setItem('sentinel_token', data.accessToken);
        set({
          token: data.accessToken,
          user: {
            userId: data.userId,
            username: data.username,
            email: data.email,
          },
          isAuthenticated: true,
        });
      },

      clearAuth: () => {
        localStorage.removeItem('sentinel_token');
        localStorage.removeItem('sentinel_user');
        localStorage.removeItem('sentinel_app_state');
        set({ user: null, token: null, isAuthenticated: false });
      },
    }),
    {
      name: 'sentinel_user',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
