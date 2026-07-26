import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { Role, User } from '../types';

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  login: (email: string) => Promise<void>;
  signup: (name: string, email: string, departmentId?: string) => Promise<void>;
  logout: () => void;
  switchDemoUser: (email: string) => Promise<void>;
  refreshCurrentUser: () => Promise<void>;
  hasRole: (role: Role | Role[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const DEMO_ACCOUNTS = [
  { label: 'System Admin', email: 'admin@assetflow.com', role: 'admin' },
  { label: 'Asset Manager', email: 'manager@assetflow.com', role: 'asset_manager' },
  { label: 'Dept Head (Eng)', email: 'depthead@assetflow.com', role: 'dept_head' },
  { label: 'Employee (Priya)', email: 'priya@assetflow.com', role: 'employee' },
  { label: 'Employee (Rajesh)', email: 'rajesh@assetflow.com', role: 'employee' },
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Load saved session or default to Admin demo account
  useEffect(() => {
    const savedEmail = localStorage.getItem('assetflow_user_email') || 'admin@assetflow.com';
    api.login(savedEmail)
      .then(user => setCurrentUser(user))
      .catch(() => {
        // Fallback to default admin
        return api.login('admin@assetflow.com').then(u => setCurrentUser(u));
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string) => {
    setLoading(true);
    try {
      const user = await api.login(email);
      setCurrentUser(user);
      localStorage.setItem('assetflow_user_email', user.email);
    } finally {
      setLoading(false);
    }
  };

  const signup = async (name: string, email: string, departmentId?: string) => {
    setLoading(true);
    try {
      const user = await api.signup(name, email, departmentId);
      setCurrentUser(user);
      localStorage.setItem('assetflow_user_email', user.email);
    } finally {
      setLoading(false);
    }
  };

  const switchDemoUser = async (email: string) => {
    setLoading(true);
    try {
      const user = await api.login(email);
      setCurrentUser(user);
      localStorage.setItem('assetflow_user_email', user.email);
    } finally {
      setLoading(false);
    }
  };

  const refreshCurrentUser = async () => {
    if (currentUser?.email) {
      const updated = await api.login(currentUser.email);
      setCurrentUser(updated);
    }
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('assetflow_user_email');
  };

  const hasRole = (role: Role | Role[]): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true; // Admin has all permissions
    if (Array.isArray(role)) {
      return role.includes(currentUser.role);
    }
    return currentUser.role === role;
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        login,
        signup,
        logout,
        switchDemoUser,
        refreshCurrentUser,
        hasRole
      }}
    >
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
