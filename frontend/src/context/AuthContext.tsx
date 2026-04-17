import { createContext, useContext, useCallback, useMemo, type ReactNode } from 'react';
import { useAuthStore, type User } from '../store/authStore';
import { apiClient } from '../api/client';

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}

interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  register: (data: RegisterData) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const { user, accessToken, isAuthenticated, setAuth, logout: storeLogout } = useAuthStore();

  const login = useCallback(async ({ email, password }: LoginCredentials) => {
    const response = await apiClient.post<{
      user: User;
      access_token: string;
      refresh_token: string;
    }>('/auth/login', { email, password });

    setAuth(response.user, response.access_token, response.refresh_token);
  }, [setAuth]);

  const logout = useCallback(() => {
    storeLogout();
    apiClient.post('/auth/logout').catch(() => {
      // ignore logout errors
    });
  }, [storeLogout]);

  const register = useCallback(async (data: RegisterData) => {
    const response = await apiClient.post<{
      user: User;
      access_token: string;
      refresh_token: string;
    }>('/auth/register', data);

    setAuth(response.user, response.access_token, response.refresh_token);
  }, [setAuth]);

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isAuthenticated,
      login,
      logout,
      register,
    }),
    [user, accessToken, isAuthenticated, login, logout, register]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
