import Link from 'next/link';
import { CalendarHeart } from 'lucide-react';

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-display text-lg font-medium text-ink">
      <span className="rounded-full bg-brand-600 p-1.5 text-white">
        <CalendarHeart className="h-4 w-4" />
      </span>
      EventHub
    </Link>
  );
}
