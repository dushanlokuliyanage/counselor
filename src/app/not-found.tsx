import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF4EE] px-4 py-16 text-center text-[#2D2338]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C5466]">
        404 &bull; Page Not Found
      </p>
      <h1 className="font-heading mt-3 text-4xl font-normal sm:text-5xl">
        We couldn&apos;t find that <em className="italic">page</em>.
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#5C5466]">
        The page you are looking for may have moved or is no longer available.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-3 rounded-md border border-[#2D2338]/30 bg-transparent py-1.5 pr-1.5 pl-4 text-xs font-semibold text-[#2D2338] transition-colors hover:border-[#2D2338]/60 hover:bg-[#2D2338]/5"
        >
          <span>Return Home</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-sm border border-[#2D2338]/20 bg-transparent text-[#2D2338]">
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          href="/contact"
          className="inline-flex items-center gap-3 rounded-md border border-[#2D2338]/30 bg-transparent py-1.5 pr-1.5 pl-4 text-xs font-semibold text-[#2D2338] transition-colors hover:border-[#2D2338]/60 hover:bg-[#2D2338]/5"
        >
          <span>Contact Us</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-sm border border-[#2D2338]/20 bg-transparent text-[#2D2338]">
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </div>
    </div>
  );
}
