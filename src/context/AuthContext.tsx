'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

interface SiteSettings {
  email: string;
  phone_1: string;
  phone_2: string;
  address: string;
}

interface CustomUser {
  id: string;
  email: string;
}

interface AuthContextType {
  user: CustomUser | null;
  /** Non-secret marker: the real signed token lives in an HttpOnly cookie. */
  token: string | null;
  loading: boolean;
  login: (user: CustomUser) => void;
  logout: () => void;
  siteSettings: SiteSettings;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CustomUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>({
    email: 'kadamproduction123@gmail.com',
    phone_1: '9537330003',
    phone_2: '8866655651',
    address: 'Gaurav Path Road, Palanpur, Surat, Gujarat',
  });

  useEffect(() => {
    async function checkSession() {
      try {
        const publicRes = await fetch('/api/public/data', { cache: 'no-store' });
        if (publicRes.ok) {
          const data = await publicRes.json();
          if (data.settings) setSiteSettings(data.settings);
        }
      } catch (err) {
        console.error('Failed to load site settings');
      }

      try {
        // Only the legacy /admin area needs this probe. Public pages must not
        // call it: an anonymous visitor always gets 401 and a console error.
        if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
          const sessionRes = await fetch('/api/admin/session', { cache: 'no-store' });
          if (sessionRes.ok) {
            const data = await sessionRes.json();
            if (data?.authenticated && data?.user) {
              setUser(data.user);
              setToken('cookie-session');
            }
          }
        }
      } catch (err) {
        console.error('Session verify error');
      } finally {
        setLoading(false);
      }
    }
    checkSession();
  }, []);

  const login = (newUser: CustomUser) => {
    // The login route sets the signed, HttpOnly cookie itself.
    setToken('cookie-session');
    setUser(newUser);
  };

  const logout = async () => {
    setToken(null);
    setUser(null);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // Redirect anyway; the server session cookie will expire.
    }
    window.location.href = '/admin/login';
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, siteSettings }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
