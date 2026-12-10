import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, getStubUserId, setStubUserId } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [stubUsers, setStubUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    setLoading(true);
    try {
      const [meData, listData] = await Promise.all([
        apiRequest('/auth/me'),
        apiRequest('/auth/stub-users'),
      ]);
      setUser(meData.user);
      setStubUsers(listData.users || []);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const switchStubUser = async (userId) => {
    setStubUserId(userId);
    await loadCurrentUser();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        stubUsers,
        currentStubUserId: getStubUserId(),
        loading,
        switchStubUser,
        refreshUser: loadCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
