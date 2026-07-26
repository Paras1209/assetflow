import React, { createContext, useContext, useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { firebaseAuth, userService, seedService } from '../services/firebaseService';
import { Role, User } from '../types';

interface AuthContextType {
  currentUser: User | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string, departmentId?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshCurrentUser: () => Promise<void>;
  hasRole: (role: Role | Role[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [initialized, setInitialized] = useState(false);

  // Initialize and listen to auth state changes
  useEffect(() => {
    const unsubscribe = firebaseAuth.onAuthStateChange(async (fbUser) => {
      setFirebaseUser(fbUser);
      
      if (fbUser) {
        try {
          const userData = await firebaseAuth.getCurrentUser();
          setCurrentUser(userData);
        } catch (error) {
          console.error('Error fetching user data:', error);
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
      
      setLoading(false);
      setInitialized(true);
    });

    return () => unsubscribe();
  }, []);

  // Seed initial data on first load (only once, when user is authenticated)
  useEffect(() => {
    if (initialized && !loading && firebaseUser) {
      seedService.seedInitialData().catch(console.error);
    }
  }, [initialized, loading, firebaseUser]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const user = await firebaseAuth.login(email, password);
      setCurrentUser(user);
    } finally {
      setLoading(false);
    }
  };

  const signup = async (name: string, email: string, password: string, departmentId?: string) => {
    setLoading(true);
    try {
      const user = await firebaseAuth.signup(email, password, name, departmentId);
      setCurrentUser(user);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await firebaseAuth.logout();
      setCurrentUser(null);
      setFirebaseUser(null);
    } finally {
      setLoading(false);
    }
  };

  const refreshCurrentUser = async () => {
    if (firebaseUser) {
      const updated = await firebaseAuth.getCurrentUser();
      setCurrentUser(updated);
    }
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
        firebaseUser,
        loading,
        login,
        signup,
        logout,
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
