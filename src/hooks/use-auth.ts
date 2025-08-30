'use client';

import { useState, useEffect } from 'react';
import { User } from '@/types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // TODO: Check for existing auth token and validate user
    // For now, just set loading to false
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    // TODO: Implement login logic
    console.log('Logging in with:', email, password);
  };

  const register = async (name: string, email: string, password: string) => {
    // TODO: Implement registration logic
    console.log('Registering with:', name, email, password);
  };

  const logout = () => {
    setUser(null);
    // TODO: Clear auth token
  };

  return {
    user,
    isLoading,
    login,
    register,
    logout,
    isAuthenticated: !!user,
  };
}
