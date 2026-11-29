'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authAPI } from '@/lib/api';
import toast from 'react-hot-toast';
import { Field } from '@/components/ui';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await authAPI.register({ username, email, password });
      const createdUser = res.data;

      if (createdUser.role === 'admin') {
        toast.success('Admin account created as the first user. You can sign in right away.');
      } else {
        toast.success('Registration received. You can sign in after an admin approves your account.');
      }
      router.push('/login');
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Registration failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-[1440px] justify-center px-4 pb-24 pt-16 sm:px-6 lg:px-10 md:pt-20">
      <div className="w-full max-w-[420px]">
        <p className="font-mono text-sm text-muted-foreground">
          <span className="text-primary">$</span> useradd
        </p>
        <h1 className="mt-3 font-mono text-4xl font-extrabold tracking-tighter">
          Sign up<span className="text-primary glow-text">_</span>
        </h1>
        <p className="mt-3 text-muted-foreground">
          Create an account to comment, write posts and use the AI chat. New accounts are approved by an admin.
        </p>

        <form onSubmit={handleSubmit} className="card mt-8 flex flex-col gap-5 p-6 sm:p-8">
          <Field id="register-username" label="username">
            <input
              id="register-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="text-field"
              required
            />
          </Field>
          <Field id="register-email" label="email">
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="text-field"
              required
            />
          </Field>
          <Field id="register-password" label="password" hint="At least 6 characters.">
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="text-field"
              required
              minLength={6}
            />
          </Field>
          <button type="submit" disabled={loading} className="btn-primary mt-1 w-full">
            {loading ? 'creating account…' : 'create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
