import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'staff_app_token';
const VALIDATED_KEY = 'staff_app_validated';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setTokenState] = useState(() => localStorage.getItem(STORAGE_KEY));
  const [loading, setLoading] = useState(false);

  const setToken = useCallback((newToken) => {
    if (newToken) {
      localStorage.setItem(STORAGE_KEY, newToken);
      setTokenState(newToken);
    } else {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(VALIDATED_KEY);
      setTokenState(null);
      setUser(null);
    }
  }, []);

  const login = useCallback((userData, newToken) => {
    setUser(userData);
    setToken(newToken);
    localStorage.setItem(VALIDATED_KEY, 'true');
  }, [setToken]);

  const logout = useCallback(() => {
    setToken(null);
  }, [setToken]);

  useEffect(() => {
    // Only validate if we have a token AND it hasn't been validated in this session
    const wasValidated = localStorage.getItem(VALIDATED_KEY);
    
    if (!token || wasValidated) {
      setLoading(false);
      return;
    }
    
    const controller = new AbortController();
    setLoading(true);
    
    const validateToken = async () => {
      try {
        const response = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        
        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
          localStorage.setItem(VALIDATED_KEY, 'true');
        } else {
          // Token is invalid, clear it
          setToken(null);
        }
      } catch (err) {
        // Only clear token if it's not an abort error
        if (err.name !== 'AbortError') {
          setToken(null);
        }
      } finally {
        setLoading(false);
      }
    };
    
    validateToken();
    
    return () => controller.abort();
  }, [token, setToken]);

  const value = { user, token, loading, login, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
