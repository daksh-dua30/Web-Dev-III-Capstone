import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('cadence_token');
    if (!token) {
      setUser(null);
      setWorkspaces([]);
      setLoading(false);
      return null;
    }

    try {
      const data = await authService.getMe();
      setUser(data.user);
      setWorkspaces(data.workspaces || []);
      return data;
    } catch {
      localStorage.removeItem('cadence_token');
      localStorage.removeItem('cadence_workspace_id');
      setUser(null);
      setWorkspaces([]);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    localStorage.setItem('cadence_token', data.token);
    await refreshMe();
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    localStorage.setItem('cadence_token', data.token);
    await refreshMe();
    return data;
  };

  const logout = () => {
    localStorage.removeItem('cadence_token');
    localStorage.removeItem('cadence_workspace_id');
    setUser(null);
    setWorkspaces([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        workspaces,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
