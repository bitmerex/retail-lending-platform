import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useActor } from './useActor';
import { useEffect, useState } from 'react';
import type { UserProfile } from '../backend';
import { UserRole } from '../backend';
import { useInternetIdentity } from './useInternetIdentity';

interface AuthUser {
  email: string;
  isAdmin: boolean;
}

interface AuthState {
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
  logout: () => void;
}

const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      logout: () => set({ user: null }),
    }),
    {
      name: 'auth-storage',
    }
  )
);

export function useAuth() {
  const { user, setUser, logout: clearUser } = useAuthStore();
  const { actor } = useActor();
  const { identity } = useInternetIdentity();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Verify user session on mount
    const verifySession = async () => {
      if (user && actor && identity) {
        try {
          // Verify user still exists in backend
          const profile = await actor.getUserProfileByEmail(user.email);
          if (!profile) {
            // User no longer exists, clear auth
            clearUser();
          } else {
            // Update admin status if it changed
            const isAdmin = profile.role === UserRole.admin;
            if (user.isAdmin !== isAdmin) {
              setUser({
                email: user.email,
                isAdmin,
              });
            }
          }
        } catch (error) {
          console.error('Session verification failed:', error);
          // Clear auth on verification failure
          clearUser();
        }
      }
      setIsLoading(false);
    };

    verifySession();
  }, [actor, user?.email, identity]);

  const login = async (email: string, password: string, isAdminLogin: boolean = false): Promise<UserProfile> => {
    if (!actor) throw new Error('Actor not available');
    if (!identity) throw new Error('Identity not available');

    // Trim email to avoid whitespace issues
    const trimmedEmail = email.trim();

    try {
      let profile: UserProfile;
      
      if (isAdminLogin) {
        // Use admin login endpoint for admin authentication
        profile = await actor.loginAdmin(trimmedEmail, password);
      } else {
        // Use regular login endpoint
        profile = await actor.loginUser(trimmedEmail, password);
      }

      // Verify admin status matches expected role
      const isAdmin = profile.role === UserRole.admin;
      
      // For admin login, ensure the profile has admin role
      if (isAdminLogin && !isAdmin) {
        throw new Error('This account does not have admin privileges');
      }

      // For admin login, ensure the profile is verified
      if (isAdminLogin && !profile.isVerified) {
        throw new Error('Admin account is not verified');
      }

      // Set user in auth store
      setUser({
        email: profile.email,
        isAdmin,
      });

      return profile;
    } catch (error: any) {
      // Clear any stale auth state on login failure
      clearUser();
      throw error;
    }
  };

  const register = async (email: string, password: string, name: string, profileType: any): Promise<void> => {
    if (!actor) throw new Error('Actor not available');
    if (!identity) throw new Error('Identity not available');

    // Trim email to avoid whitespace issues
    const trimmedEmail = email.trim();

    try {
      // Register user with backend
      await actor.registerUser(trimmedEmail, password, name, profileType);

      // Auto-login after registration using appropriate login method
      const isAdminEmail = trimmedEmail === 'ositaegeonu@gmail.com';
      const profile = isAdminEmail 
        ? await actor.loginAdmin(trimmedEmail, password)
        : await actor.loginUser(trimmedEmail, password);
      
      const isAdmin = profile.role === UserRole.admin;
      
      // Set user in auth store
      setUser({
        email: profile.email,
        isAdmin,
      });
    } catch (error: any) {
      // Clear any stale auth state on registration failure
      clearUser();
      throw error;
    }
  };

  const logout = () => {
    clearUser();
  };

  return {
    user,
    isLoading,
    login,
    register,
    logout,
  };
}
