'use client';

import { useState, useLayoutEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { authAPI } from '@/lib/api';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export default function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const router = useRouter();
  const { user, setUser, setToken, setLoading, logout } = useAuthStore();
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setChecking(false);
      router.replace('/login');
      return;
    }

    authAPI
      .getMe()
      .then((res) => {
        setUser(res.data);
        setToken(token);
        setLoading(false);
        setError(null);
        setChecking(false);
      })
      .catch((err) => {
        setLoading(false);
        const detail = err.response?.data?.detail;
        if (detail) {
          setError(detail);
          setChecking(false);
        } else {
          localStorage.removeItem('token');
          setChecking(false);
          router.replace('/login');
        }
      });
  }, [router, setLoading, setToken, setUser]);

  useLayoutEffect(() => {
    if (!user) return;
    if (requireAdmin && user.role !== 'admin') {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Required for admin role check
      setError('Only administrators can access this page.');
      setChecking(false);
    }
  }, [requireAdmin, user]);

  if (checking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="animate-pulse font-mono text-sm text-muted-foreground">checking session…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 p-4 text-center">
        <p className="font-mono text-sm text-muted-foreground">
          <span className="text-destructive">error:</span> permission denied
        </p>
        <p className="max-w-md text-lg font-semibold">{error}</p>
        <button
          className="btn-outline"
          onClick={() => {
            logout();
            router.replace('/');
          }}
        >
          go back home
        </button>
      </div>
    );
  }

  if (!user && typeof window !== 'undefined' && localStorage.getItem('token')) {
     // Still loading user data
     return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="animate-pulse font-mono text-sm text-muted-foreground">checking session…</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
}
