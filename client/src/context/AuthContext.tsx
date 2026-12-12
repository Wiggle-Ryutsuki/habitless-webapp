import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role, AuthContextType } from '../types/auth.js';

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize session on page load / refresh
  useEffect(() => {
    async function initAuth() {
      try {
        const res = await fetch('/api/auth/me', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });

        if (res.ok) {
          const userData = await res.json();
          setUser(userData);
        } else {
          setUser(null);
        }
      } catch (err) {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    initAuth();
  }, []);

  const clearError = () => setError(null);

  const login = async (email: string, password: string): Promise<User> => {
    setError(null);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      const msg = data?.error?.message || 'Invalid email or password.';
      setError(msg);
      throw new Error(msg);
    }

    setUser(data.user);
    return data.user;
  };

  const register = async (formData: { email: string; password: string; fullName: string; role: Role }): Promise<User> => {
    setError(null);
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(formData),
    });

    const data = await res.json();

    if (!res.ok) {
      const msg = data?.error?.message || 'Registration failed.';
      setError(msg);
      throw new Error(msg);
    }

    setUser(data.user);
    return data.user;
  };

  const logout = async (options?: { skipRequest?: boolean }) => {
    try {
      if (!options?.skipRequest) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'include',
        });
      }
    } finally {
      setUser(null);
      setError(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, error, login, register, logout, clearError }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

