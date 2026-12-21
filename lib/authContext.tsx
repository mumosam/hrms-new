'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  role: string;
  dept?: string;
  position?: string;
  avatar?: string;
  gender?: string;
  isFirstLogin: boolean;
  isActive: boolean;
  isIntern?: boolean;
  employeeId?: string;
  status?: string;
  isEmailVerified?: boolean;
}

export type { User };
export type AuthUser = User;

interface LoginParams {
  username: string;
  password: string;
}

interface LoginResponse {
  success: boolean;
  error?: string;
  firstLogin?: boolean;
  user?: User;
  requiresActivation?: boolean;
  message?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isLoggingIn: boolean;
  login: (params: LoginParams) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  updateUser: (updated: Partial<User>) => void;
  getAuthHeader: () => { Authorization: string } | {};
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Load user from localStorage on mount
  useEffect(() => {
    const loadUser = () => {
      try {
        const storedUser = localStorage.getItem('auth_user');
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          // Validate that the user object has required fields
          if (parsedUser && parsedUser.email) {
            // Ensure user has an id field
            if (!parsedUser.id && parsedUser.employeeId) {
              parsedUser.id = parsedUser.employeeId;
            }
            setUser(parsedUser);
            console.log('✅ User loaded from localStorage:', parsedUser.email, 'Role:', parsedUser.role, 'ID:', parsedUser.id);
          } else {
            console.warn('⚠️ Invalid user data in localStorage, removing...');
            localStorage.removeItem('auth_user');
          }
        } else {
          console.log('No stored user found');
        }
      } catch (error) {
        console.error('Failed to load user:', error);
        localStorage.removeItem('auth_user');
      } finally {
        // Small delay to ensure smooth transition
        setTimeout(() => {
          setIsLoading(false);
        }, 100);
      }
    };
    loadUser();
  }, []);

  const login = async ({ username, password }: LoginParams): Promise<LoginResponse> => {
    // Prevent multiple simultaneous login attempts
    if (isLoggingIn) {
      console.log('⏳ Login already in progress, please wait...');
      return { success: false, error: 'Login already in progress' };
    }

    try {
      setIsLoggingIn(true);
      setLoginError(null);
      console.log('🔄 Login attempt for:', username);
      
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      
      const data = await res.json();
      console.log('📊 Login response status:', res.status);
      
      // Check if account needs activation (403 with requiresActivation flag)
      if (res.status === 403 && data.requiresActivation) {
        setLoginError(data.message || 'Please activate your account first.');
        return {
          success: false,
          requiresActivation: true,
          message: data.message || 'Please activate your account first. Check your email for the activation link.',
        };
      }
      
      // Handle other non-OK responses
      if (!res.ok) {
        const errorMsg = data.error || 'Login failed';
        setLoginError(errorMsg);
        return { success: false, error: errorMsg };
      }
      
      // Successful login
      if (data.user) {
        // Ensure user has an id field
        const userData = {
          ...data.user,
          id: data.user.id || data.user.employeeId || data.user.userId || '',
        };
        
        // Store user in localStorage
        localStorage.setItem('auth_user', JSON.stringify(userData));
        setUser(userData);
        setLoginError(null);
        console.log('✅ Login successful for:', userData.email, 'Role:', userData.role, 'ID:', userData.id);
        
        return {
          success: true,
          firstLogin: data.requiresPasswordChange || userData.isFirstLogin,
          user: userData,
        };
      }
      
      setLoginError('No user data returned');
      return { success: false, error: 'No user data returned' };
    } catch (error) {
      console.error('Login error:', error);
      setLoginError('Network error. Please try again.');
      return { success: false, error: 'Network error. Please try again.' };
    } finally {
      setIsLoggingIn(false);
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout API error:', error);
    }
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_token');
    sessionStorage.clear();
    window.location.assign('/login');
  };

  const updateUser = (updated: Partial<User>) => {
    setUser(prev => {
      const next = prev ? { ...prev, ...updated } : null;
      if (next) {
        localStorage.setItem('auth_user', JSON.stringify(next));
        console.log('✅ User updated:', next.email);
      }
      return next;
    });
  };

  const getAuthHeader = () => {
    if (!user) return {};
    const token = localStorage.getItem('auth_token');
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
    return {};
  };

  const clearError = () => {
    setLoginError(null);
  };

  // 🔥 FIX: Don't render children until loading is complete
  if (isLoading) {
    // Return a loading state to prevent white screen
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #b22698 0%, #8a1e76 100%)' }}>
        <div className="bg-white p-8 rounded-3xl shadow-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
          <p className="text-gray-500 text-sm mt-4 text-center">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ 
      user, 
      isLoading, 
      isLoggingIn, 
      login, 
      logout, 
      updateUser, 
      getAuthHeader,
      clearError 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}