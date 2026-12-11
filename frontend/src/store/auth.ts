import { create } from 'zustand';
import type { User } from '../types';
import * as authApi from '../api/auth';
import { clearSession, SESSION_EXPIRED_EVENT } from '../api/client';
import { useCartStore } from './cart';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { full_name: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const signedOut = { user: null, isAuthenticated: false, isAdmin: false };
const signedIn = (user: User) => ({ user, isAuthenticated: true, isAdmin: user.role === 'admin' });

// Read synchronously so a page reload does not bounce a signed-in user to /login
const restore = () => {
  try {
    const user = localStorage.getItem('access_token') && localStorage.getItem('user');
    return user ? signedIn(JSON.parse(user) as User) : signedOut;
  } catch {
    clearSession();
    return signedOut;
  }
};

export const useAuthStore = create<AuthState>((set) => {
  const startSession = async (tokens: authApi.TokenResponse) => {
    localStorage.setItem('access_token', tokens.access_token);
    localStorage.setItem('refresh_token', tokens.refresh_token);
    const me = await authApi.getMe();
    localStorage.setItem('user', JSON.stringify(me));
    set(signedIn(me));
    await useCartStore.getState().mergeIntoServer();
  };

  return {
    ...restore(),

    login: async (email, password) => startSession(await authApi.login({ email, password })),
    register: async (data) => startSession(await authApi.register(data)),

    logout: async () => {
      try {
        await authApi.logout(); // revokes the tokens on the server
      } catch {
        // Signing out locally must work even if the server is unreachable
      }
      clearSession();
      useCartStore.getState().reset();
      set(signedOut);
    },

    updateUser: (user) => {
      localStorage.setItem('user', JSON.stringify(user));
      set(signedIn(user));
    },
  };
});

window.addEventListener(SESSION_EXPIRED_EVENT, () => {
  useCartStore.getState().reset();
  useAuthStore.setState(signedOut);
});
