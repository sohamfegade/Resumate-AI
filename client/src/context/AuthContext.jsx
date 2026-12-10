import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearRegisteredOnDevice,
  getStoredToken,
  markRegisteredOnDevice,
  setStoredToken,
} from '../services/api';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsInitializing(false);
      return;
    }

    try {
      const currentUser = await authService.fetchCurrentUser();
      setUser(currentUser);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setStoredToken(null);
      setUser(null);
    };
    window.addEventListener('resumate:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('resumate:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async (credentials) => {
    const { user: signedInUser, token } = await authService.loginAccount(credentials);
    setStoredToken(token);
    markRegisteredOnDevice();
    setUser(signedInUser);
    return signedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    const { user: newUser } = await authService.registerAccount(payload);
    markRegisteredOnDevice();
    return newUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await authService.logoutAccount();
      }
    } catch {
      // Clear local session regardless of network errors during logout.
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const updatedUser = await authService.updateUserProfile(payload);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const deleteAccount = useCallback(async (password) => {
    const result = await authService.deleteUserAccount(password);
    setStoredToken(null);
    clearRegisteredOnDevice();
    setUser(null);
    return result;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      login,
      register,
      logout,
      updateProfile,
      deleteAccount,
      refreshUser: loadSession,
    }),
    [user, isInitializing, login, register, logout, updateProfile, deleteAccount, loadSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
