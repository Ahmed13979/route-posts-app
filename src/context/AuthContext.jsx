import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  const saveToken = useCallback((newToken) => {
    if (newToken) {
      localStorage.setItem('token', newToken);
    } else {
      localStorage.removeItem('token');
    }
    setToken(newToken || '');
  }, []);

  const logout = useCallback(() => {
    saveToken('');
    setUser(null);
  }, [saveToken]);

  const fetchProfile = useCallback(async () => {
    const activeToken = localStorage.getItem('token');
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/users/profile-data');
      const profile = res.data?.data?.user || null;
      setUser(profile);
      return profile;
    } catch (err) {
      if (err?.response?.status === 401) {
        logout();
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, [token, fetchProfile]);

  const login = async (credentials) => {
    const res = await api.post('/users/signin', credentials);
    const { token: newToken, user: signedInUser } = res.data?.data || {};
    saveToken(newToken);
    setUser(signedInUser || null);
    return res.data;
  };

  const signup = async (payload) => {
    const res = await api.post('/users/signup', payload);
    const { token: newToken, user: createdUser } = res.data?.data || {};
    saveToken(newToken);
    setUser(createdUser || null);
    return res.data;
  };

  const changePassword = async (payload) => {
    const res = await api.patch('/users/change-password', payload);
    const newToken = res.data?.data?.token;
    if (newToken) {
      saveToken(newToken);
    }
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated: Boolean(token),
        login,
        signup,
        logout,
        changePassword,
        refreshProfile: fetchProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
