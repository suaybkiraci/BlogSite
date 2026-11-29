'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';
import { Field } from '@/components/ui';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { setToken, setUser } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await authAPI.login({ username, password });
      const { access_token } = response.data;
      
      setToken(access_token);
      
      // Fetch user profile
      const userResponse = await authAPI.getMe();
      setUser(userResponse.data);
      
      toast.success('Signed in successfully!');
      router.push('/');
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Sign in failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-[1440px] justify-center px-4 pb-24 pt-16 sm:px-6 lg:px-10 md:pt-20">
      <div className="w-full max-w-[420px]">
        <p className="font-mono text-sm text-muted-foreground">
          <span className="text-primary">$</span> ssh suayb.com
        </p>
        <h1 className="mt-3 font-mono text-4xl font-extrabold tracking-tighter">
          Log in<span className="text-primary glow-text">_</span>
        </h1>
        <p className="mt-3 text-muted-foreground">Welcome back. Sign in to write posts and use the AI chat.</p>

        <form onSubmit={handleSubmit} className="card mt-8 flex flex-col gap-5 p-6 sm:p-8">
          <Field id="login-username" label="username">
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="text-field"
              required
            />
          </Field>
          <Field id="login-password" label="password">
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="text-field"
              required
            />
          </Field>
          <button type="submit" disabled={loading} className="btn-primary mt-1 w-full">
            {loading ? 'logging in…' : 'log in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don’t have an account?{' '}
          <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
