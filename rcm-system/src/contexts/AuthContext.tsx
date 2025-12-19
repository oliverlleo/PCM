import React, { createContext, useContext, useState, useEffect } from 'react';
import { type User, onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../firebaseConfig';

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  mockLogin: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  return useContext(AuthContext);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Explicit Check for Placeholder Keys (User Requirement)
    // If the keys are clearly invalid placeholders, we skip Firebase Auth initialization
    // to prevent the app from hanging in "loading" state.
    const isPlaceholderConfig = auth.app.options.apiKey === "SUA_API_KEY_AQUI";

    if (isPlaceholderConfig) {
        console.warn("Firebase Config is using placeholders. Skipping Auth initialization.");
        setLoading(false);
        return;
    }

    // 2. Normal Firebase Auth Flow
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = onAuthStateChanged(auth, (user) => {
        setCurrentUser(user);
        setLoading(false);
      }, (error) => {
          console.error("Auth Error:", error);
          setLoading(false);
      });
    } catch (error) {
      console.error("Firebase Auth Init Failed:", error);
      setLoading(false);
    }

    return () => {
        if (unsubscribe) unsubscribe();
    };
  }, []);

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      setCurrentUser(null);
    }
  };

  const mockLogin = () => {
    setCurrentUser({
      uid: 'mock-user-123',
      email: 'engineer@rcm-system.com',
      displayName: 'Engenheiro PCM'
    } as User);
    setLoading(false);
  };

  const value = {
    currentUser,
    loading,
    logout,
    mockLogin
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
