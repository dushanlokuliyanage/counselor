'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  BriefcaseMedical,
  CalendarCheck,
  Clock,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  X,
} from 'lucide-react';
import { createBrowserRpcClient } from '@/lib/rpc';

const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/appointments', label: 'Appointments', icon: CalendarCheck },
  { href: '/admin/availability', label: 'Availability', icon: Clock },
  { href: '/admin/services', label: 'Services', icon: BriefcaseMedical },
  { href: '/admin/inquiries', label: 'Inquiries', icon: Inbox },
  { href: '/admin/settings', label: 'Site & Style', icon: Palette },
];

export function AdminSidebar({
  adminEmail,
  practiceName,
}: {
  adminEmail: string;
  practiceName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const rpc = useMemo(() => createBrowserRpcClient(), []);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await rpc.api.auth.logout.$post();
      router.push('/admin/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="px-3 py-2">
          <div className="min-w-0">
            <p className="font-heading truncate text-base font-semibold text-[#242B28]">
              {practiceName}
            </p>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5A6560]">
              Practice Admin
            </p>
          </div>
        </div>

        <nav className="mt-6 space-y-1" aria-label="Admin navigation">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-[#2D2338]/40 bg-transparent font-semibold text-[#2D2338]'
                    : 'border-transparent bg-transparent text-[#5A6560] hover:border-[#2D2338]/20 hover:text-[#2D2338]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#E6E0D4] pt-4">
        <Link
          href="/"
          className="flex items-center justify-between rounded-md border border-[#2D2338]/30 bg-transparent px-3.5 py-2.5 text-xs font-semibold text-[#2D2338] transition-colors hover:bg-[#2D2338]/5"
        >
          <span>View Public Site</span>
          <ExternalLink className="h-3.5 w-3.5 text-[#5A6560]" />
        </Link>

        <div className="px-2">
          <p className="truncate text-xs font-medium text-[#5A6560]">{adminEmail}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-2.5 rounded-md border border-red-300/70 bg-transparent px-3.5 py-2.5 text-sm font-medium text-[#8C3F38] transition-colors hover:bg-red-50/40 disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" />
          {loggingOut ? 'Signing Out...' : 'Sign Out'}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header */}
      <div className="flex items-center justify-between border-b border-[#E6E0D4] bg-white px-4 py-3 lg:hidden">
        <span className="font-heading text-base font-semibold text-[#242B28]">
          Practice Admin
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-md border border-[#2D2338]/25 bg-transparent p-2 text-[#242B28] hover:bg-[#2D2338]/5"
          aria-label="Toggle admin menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-b border-[#E6E0D4] bg-[#F8F6F1] p-4 lg:hidden">
          {navContent}
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E6E0D4] bg-[#F3F0E8] p-5 lg:block">
        <div className="sticky top-5 h-[calc(100vh-2.5rem)]">{navContent}</div>
      </aside>
    </>
  );
}
