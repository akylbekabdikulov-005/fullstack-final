'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User } from '@/types';
import { api, TOKEN_KEY } from '@/lib/api';

/** Only the site administrator signs in. Players never need an account. */
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function storage(action: 'get' | 'set' | 'remove', value?: string): string | null {
  try {
    if (action === 'get') return localStorage.getItem(TOKEN_KEY);
    if (action === 'set' && value) localStorage.setItem(TOKEN_KEY, value);
    if (action === 'remove') localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode / blocked storage: session lasts until reload */
  }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!storage('get')) {
      setIsLoading(false);
      return;
    }
    api.auth
      .me()
      .then(setUser)
      .catch(() => storage('remove'))
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.auth.adminLogin(email, password);
    storage('set', res.token);
    setUser(res.user);
  }, []);

  const logout = useCallback(() => {
    storage('remove');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, isAdmin: user?.role === 'ADMIN', login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
