import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [owner, setOwner] = useState(() => {
    const saved = localStorage.getItem('owner');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  const login = async (phone) => {
    setLoading(true);
    try {
      const res = await api.post('/login', { phone });
      if (res.success) {
        const { token: newToken, owner: newOwner } = res.data;
        setToken(newToken);
        setOwner(newOwner);
        localStorage.setItem('token', newToken);
        localStorage.setItem('owner', JSON.stringify(newOwner));
        return { success: true };
      }
      return { success: false, message: res.message || '登录失败' };
    } catch (err) {
      return { success: false, message: err.message || '登录失败' };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setOwner(null);
    localStorage.removeItem('token');
    localStorage.removeItem('owner');
  };

  const refreshProfile = async () => {
    try {
      const res = await api.get('/profile');
      if (res.success) {
        setOwner(res.data);
        localStorage.setItem('owner', JSON.stringify(res.data));
      }
    } catch (err) {
      console.error('刷新用户信息失败', err);
    }
  };

  const isAuthenticated = !!token;

  useEffect(() => {
    if (token) {
      refreshProfile();
    }
  }, [token]);

  return (
    <AuthContext.Provider value={{ token, owner, login, logout, isAuthenticated, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
