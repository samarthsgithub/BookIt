import Link from 'next/link';
import { CalendarHeart } from 'lucide-react';

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold text-slate-900">
      <span className="rounded-lg bg-brand-600 p-1.5 text-white">
        <CalendarHeart className="h-4 w-4" />
      </span>
      EventHub
    </Link>
  );
}
