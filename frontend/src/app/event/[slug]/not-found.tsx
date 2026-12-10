import Link from 'next/link';
import { buttonClass } from '@/components/ui/button';

export default function EventNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-bold">This event isn&apos;t available</h1>
      <p className="mt-2 max-w-md text-slate-500">The link may be wrong, or the organizer has unpublished or removed the event.</p>
      <Link href="/" className={buttonClass('secondary', 'md', 'mt-6')}>
        Go to EventHub
      </Link>
    </div>
  );
}
