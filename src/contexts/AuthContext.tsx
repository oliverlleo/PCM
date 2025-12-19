import React, { createContext, useContext, useState, ReactNode } from 'react';

export type UserRole = 'ADMIN' | 'ENGINEER' | 'TECHNICIAN' | 'VIEWER';

interface User {
  name: string;
  role: UserRole;
}

interface AuthContextType {
  user: User;
  setUser: (user: User) => void;
  hasPermission: (requiredRole: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Mock initial user
  const [user, setUser] = useState<User>({
    name: 'Admin User',
    role: 'ADMIN'
  });

  const hasPermission = (requiredRoles: UserRole[]) => {
    return requiredRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
