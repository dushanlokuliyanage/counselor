'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Lock, Mail } from 'lucide-react';
import { createBrowserRpcClient } from '@/lib/rpc';

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rpc = useMemo(() => createBrowserRpcClient(), []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await rpc.api.auth.login.$post({
        json: { email, password },
      });
      const data = await res.json();

      if (!res.ok) {
        const msg =
          'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Invalid email or password.';
        setError(msg);
        return;
      }

      const nextPath = searchParams.get('next');
      const safeTarget =
        nextPath && nextPath.startsWith('/admin') && !nextPath.startsWith('//')
          ? nextPath
          : '/admin';
      router.push(safeTarget);
      router.refresh();
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-[#E6E0D4] bg-white p-8 shadow-sm">
      <div className="flex flex-col items-center text-center">
        <h1 className="font-heading text-2xl font-semibold text-[#242B28]">
          Counselor Admin Portal
        </h1>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="admin-email"
            className="block text-sm font-medium text-[#242B28]"
          >
            Admin Email
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6E7772]" />
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@yourdomain.com"
              className="w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] py-3 pr-4 pl-10 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-sm font-medium text-[#242B28]"
          >
            Password
          </label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6E7772]" />
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] py-3 pr-4 pl-10 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-[#2D2338]/30 bg-transparent px-5 py-3 text-sm font-semibold text-[#2D2338] transition-colors hover:border-[#2D2338]/60 hover:bg-[#2D2338]/5 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing In...
            </>
          ) : (
            'Sign In to Dashboard'
          )}
        </button>
      </form>

      <div className="mt-6 border-t border-[#EFEAE0] pt-5 text-center">
        <Link href="/" className="text-xs font-medium text-[#5A6560] hover:text-[#355245]">
          &larr; Return to Public Practice Website
        </Link>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F6F1] px-4 py-12">
      <Suspense fallback={<div className="text-sm text-[#5A6560]">Loading...</div>}>
        <LoginFormInner />
      </Suspense>
    </div>
  );
}
