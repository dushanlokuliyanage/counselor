import { hc } from 'hono/client';
import type { AppType } from '@/server/api';

function getBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
}

export const rpcClient = hc<AppType>(getBaseUrl());

export function createBrowserRpcClient() {
  return hc<AppType>(typeof window !== 'undefined' ? window.location.origin : '');
}
